/**
 * Albamen server-side male TTS.
 * Uses the Cloudflare Worker's Google Cloud TTS endpoint.
 * The server explicitly selects Google Chirp 3 HD Charon (MALE) for RU/TR/EN.
 * No Web Speech API or default-browser voice fallback is permitted.
 */
(function () {
  if (window.__albamenMaleTtsLoaded) return;
  window.__albamenMaleTtsLoaded = true;

  const WORKER_URL = "https://divine-flower-a0ae.nncdecdgc.workers.dev";
  let currentAudio = null;
  let currentObjectUrl = null;
  let speaking = false;
  let sequence = 0;

  function detectLanguage(text) {
    if (/[а-яёА-ЯЁ]/.test(text)) return "ru";
    if (/[ğüşıöçĞÜŞİÖÇ]/.test(text)) return "tr";
    return "en";
  }

  function releaseAudio() {
    if (currentAudio) {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.removeAttribute("src");
      try { currentAudio.load(); } catch (_) {}
      currentAudio = null;
    }
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
    speaking = false;
  }

  function albamenStopSpeaking() {
    sequence += 1;
    releaseAudio();
  }

  async function albamenSpeak(text, language) {
    const clean = String(text || "")
      .replace(/[\u{1F000}-\u{1FFFF}]/gu, "")
      .replace(/[🚀🌌👨‍🚀⭐🛸💫🌟]/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2500);

    if (!clean) return false;

    albamenStopSpeaking();
    const thisSequence = sequence;
    const lang = ["ru", "tr", "en"].includes(String(language || "").toLowerCase())
      ? String(language).toLowerCase()
      : detectLanguage(clean);

    speaking = true;

    try {
      const response = await fetch(WORKER_URL + "/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, language: lang })
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || ("TTS HTTP " + response.status));
      }

      const data = await response.json();
      if (thisSequence !== sequence) return false;
      if (data.gender !== "MALE" || !String(data.voice || "").endsWith("-Charon")) {
        throw new Error("TTS voice validation failed: male Charon voice was not confirmed");
      }
      if (!data.audioBase64) throw new Error("TTS response contains no audio");

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

      currentObjectUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      currentAudio = new Audio(currentObjectUrl);
      currentAudio.preload = "auto";
      currentAudio.volume = 1;

      currentAudio.onended = () => {
        if (thisSequence === sequence) releaseAudio();
      };
      currentAudio.onerror = () => {
        if (thisSequence === sequence) releaseAudio();
      };

      await currentAudio.play();
      return true;
    } catch (error) {
      if (thisSequence === sequence) releaseAudio();
      console.warn("[Albamen TTS] Male server voice failed; browser fallback is intentionally disabled:", error.message || error);
      throw error;
    }
  }

  window.albamenSpeak = albamenSpeak;
  window.albamenStopSpeaking = albamenStopSpeaking;
  window.albamenIsSpeaking = () => speaking;

  console.info("[Albamen TTS] Male-only Google Cloud voice module loaded.");
})();
