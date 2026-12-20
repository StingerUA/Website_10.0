"""
Albamen free multilingual TTS service — Chatterbox Multilingual V3 on Modal.
A separate app: does not modify the existing Albamen GGUF model service.
"""

import os
import re
import modal

ROUTE_TOKEN = os.environ.get("ALBAMEN_TTS_ROUTE_TOKEN", "").strip()
if not re.fullmatch(r"[a-f0-9]{64}", ROUTE_TOKEN):
    raise RuntimeError("Run deploy-albamen-tts.ps1 to generate the private TTS route token.")

APP_NAME = "albamen-chatterbox-tts"
VOLUME_NAME = "albamen-tts-cache"
CACHE_DIR = "/cache"
VOICE_DIR = f"{CACHE_DIR}/voices"

app = modal.App(APP_NAME)
model_volume = modal.Volume.from_name(VOLUME_NAME, create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "libsndfile1", "git")
    .pip_install(
        "chatterbox-tts @ https://github.com/resemble-ai/chatterbox/archive/65b18437192794391a0308a8f705b1e33e633948.zip",
        "fastapi[standard]==0.124.4",
        "soundfile==0.13.1",
        "numpy<2",
    )
    .env(
        {
            "HF_HOME": f"{CACHE_DIR}/huggingface",
            "HUGGINGFACE_HUB_CACHE": f"{CACHE_DIR}/huggingface/hub",
            "TRANSFORMERS_CACHE": f"{CACHE_DIR}/huggingface/transformers",
        }
    )
)

@app.function(
    image=image,
    gpu="T4",
    memory=24576,
    timeout=900,
    startup_timeout=900,
    scaledown_window=120,
    max_containers=1,
    env={"ALBAMEN_TTS_ROUTE_TOKEN": ROUTE_TOKEN},
    volumes={CACHE_DIR: model_volume},
)
@modal.asgi_app()
def web_app():
    import asyncio
    import os
    import re
    import threading
    import urllib.request
    from contextlib import asynccontextmanager
    from io import BytesIO

    import numpy as np
    import soundfile as sf
    from fastapi import FastAPI, HTTPException, Request
    from fastapi.responses import Response

    route_token = os.environ.get("ALBAMEN_TTS_ROUTE_TOKEN", "").strip()
    # Temporary male reference from the upstream Chatterbox demo. It is
    # automatically replaced when /cache/voices/albamen_reference.wav is uploaded.
    default_reference_url = (
        "https://storage.googleapis.com/chatterbox-demo-samples/mtl_prompts/ru_m.flac"
    )
    user_reference_path = f"{VOICE_DIR}/albamen_reference.wav"
    temporary_reference_path = f"{VOICE_DIR}/default_male_ru.flac"

    engine = {"model": None, "voice_path": None, "ready": False, "error": None}
    generation_lock = threading.Lock()

    def ensure_reference_file():
        os.makedirs(VOICE_DIR, exist_ok=True)

        if os.path.isfile(user_reference_path) and os.path.getsize(user_reference_path) > 2048:
            return user_reference_path

        if not os.path.isfile(temporary_reference_path) or os.path.getsize(temporary_reference_path) < 2048:
            request = urllib.request.Request(
                default_reference_url,
                headers={"User-Agent": "Albamen-TTS/1.0"},
            )
            with urllib.request.urlopen(request, timeout=45) as response:
                audio = response.read()

            if len(audio) < 2048:
                raise RuntimeError("Temporary male voice reference download was empty.")

            temporary_download = temporary_reference_path + ".download"
            with open(temporary_download, "wb") as file:
                file.write(audio)
            os.replace(temporary_download, temporary_reference_path)
            model_volume.commit()

        return temporary_reference_path

    def load_engine():
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS

        os.makedirs(CACHE_DIR, exist_ok=True)
        voice_path = ensure_reference_file()

        print("[Albamen TTS] Loading Chatterbox Multilingual V3 on CUDA/T4...")
        tts_model = ChatterboxMultilingualTTS.from_pretrained(
            device="cuda",
            t3_model="v3",
        )
        model_volume.commit()
        print("[Albamen TTS] Preparing the male voice reference...")
        tts_model.prepare_conditionals(voice_path, exaggeration=0.5)

        engine["model"] = tts_model
        engine["voice_path"] = voice_path
        engine["ready"] = True
        engine["error"] = None
        print("[Albamen TTS] Model ready. Reference:", os.path.basename(voice_path))

    def split_text(text: str, max_chars: int = 260):
        words = re.sub(r"\s+", " ", text).strip().split(" ")
        chunks = []
        current = ""

        for word in words:
            if not word:
                continue
            if len(word) > max_chars:
                if current:
                    chunks.append(current)
                    current = ""
                for offset in range(0, len(word), max_chars):
                    chunks.append(word[offset : offset + max_chars])
                continue

            candidate = word if not current else current + " " + word
            if len(candidate) <= max_chars:
                current = candidate
            else:
                chunks.append(current)
                current = word

        if current:
            chunks.append(current)
        return chunks

    def synthesize(text: str, language: str) -> bytes:
        tts_model = engine["model"]
        if tts_model is None:
            raise RuntimeError("Chatterbox model is not loaded.")

        chunks = split_text(text)
        wave_parts = []
        sample_rate = int(tts_model.sr)
        silence = np.zeros(int(sample_rate * 0.18), dtype=np.float32)

        # A single male reference is shared by RU/TR/EN. Chatterbox recommends
        # cfg_weight=0 for cross-language cloning from a reference in another language.
        with generation_lock:
            for index, chunk in enumerate(chunks):
                print(
                    f"[Albamen TTS] Generating {language} segment "
                    f"{index + 1}/{len(chunks)} ({len(chunk)} chars)"
                )
                generated = tts_model.generate(
                    chunk,
                    language_id=language,
                    exaggeration=0.5,
                    cfg_weight=0.0,
                    temperature=0.8,
                )
                pcm = generated.squeeze(0).detach().float().cpu().numpy()
                pcm = np.asarray(pcm, dtype=np.float32).reshape(-1)
                if pcm.size == 0:
                    continue
                wave_parts.append(pcm)
                if index < len(chunks) - 1:
                    wave_parts.append(silence)

        if not wave_parts:
            raise RuntimeError("Chatterbox returned an empty waveform.")

        output = BytesIO()
        sf.write(output, np.concatenate(wave_parts), sample_rate, format="WAV", subtype="PCM_16")
        return output.getvalue()

    @asynccontextmanager
    async def lifespan(api: FastAPI):
        try:
            await asyncio.to_thread(load_engine)
        except Exception as exc:
            engine["error"] = str(exc)
            print("[Albamen TTS] Startup load failed:", repr(exc))
            raise
        yield
        engine["ready"] = False
        engine["model"] = None

    api = FastAPI(
        title="Albamen Chatterbox TTS",
        version="1.0.0",
        docs_url=None,
        redoc_url=None,
        lifespan=lifespan,
    )

    @api.get("/health")
    async def health():
        return {
            "ok": bool(engine["ready"]),
            "service": "albamen-chatterbox-tts",
            "model": "Chatterbox Multilingual V3",
            "gpu": "T4",
            "languages": ["ru", "tr", "en", "ar"],
            "voice_gender": "MALE",
            "voice_reference": (
                "albamen" if engine["voice_path"] == user_reference_path else "temporary_male"
            ),
            "error": engine["error"],
        }

    @api.post(f"/api/tts/{route_token}")
    async def tts(request: Request):
        try:
            body = await request.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON body")

        text = str(body.get("text") or "").strip()
        language = str(body.get("language") or "tr").lower().strip()

        if language not in {"ru", "tr", "en", "ar"}:
            raise HTTPException(status_code=400, detail="Unsupported language")
        if not text:
            raise HTTPException(status_code=400, detail="Text is empty")
        if len(text) > 2500:
            raise HTTPException(status_code=413, detail="Text is too long")
        if not engine["ready"]:
            raise HTTPException(status_code=503, detail="TTS model is starting")

        try:
            audio = await asyncio.to_thread(synthesize, text, language)
        except Exception as exc:
            print("[Albamen TTS] Synthesis failed:", type(exc).__name__, str(exc)[:300])
            raise HTTPException(status_code=500, detail="Speech synthesis failed")

        return Response(
            content=audio,
            media_type="audio/wav",
            headers={
                "Cache-Control": "no-store",
                "X-Albamen-TTS-Gender": "MALE",
                "X-Albamen-TTS-Voice": "chatterbox-v3-male-reference",
                "X-Albamen-TTS-Provider": "Chatterbox-Multilingual-V3",
                "X-Albamen-TTS-Language": language,
            },
        )

    return api
