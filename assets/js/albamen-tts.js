/**
 * Albamen server-side male TTS.
 * Uses the self-hosted Chatterbox Multilingual V3 service via Cloudflare Worker.
 * The server validates the MALE voice header. Browser speech synthesis is disabled.
 */
(function () {
  if (window.__albamenMaleTtsLoaded) return;
  window.__albamenMaleTtsLoaded = true;

  const WORKER_URL = "https://divine-flower-a0ae.nncdecdgc.workers.dev";
  let currentAudio = null;
  let currentObjectUrl = null;
  let speaking = false;
  let voicePlaybackActive = false;
  let sequence = 0;

  function notifyVoiceState(isPlaying) {
    window.__albamenVoicePlaying = isPlaying;
    window.dispatchEvent(new CustomEvent(isPlaying ? "albamen-voice-start" : "albamen-voice-stop"));
  }

  function detectLanguage(text) {
    if (/[\u0600-\u06FF]/.test(text)) return "ar";
    if (/[а-яёА-ЯЁ]/.test(text)) return "ru";
    if (/[ğüşıöçĞÜŞİÖÇ]/.test(text)) return "tr";
    return "en";
  }

  function releaseAudio() {
    if (voicePlaybackActive) {
      voicePlaybackActive = false;
      notifyVoiceState(false);
    }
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
    const lang = ["ru", "tr", "en", "ar"].includes(String(language || "").toLowerCase())
      ? String(language).toLowerCase()
      : detectLanguage(clean);

    speaking = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 510000);

    try {
      const response = await fetch(WORKER_URL + "/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, language: lang }),
        signal: controller.signal
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || detail.detail || ("TTS HTTP " + response.status));
      }

      const gender = String(response.headers.get("X-Albamen-TTS-Gender") || "").toUpperCase();
      const voice = response.headers.get("X-Albamen-TTS-Voice") || "";
      const contentType = response.headers.get("Content-Type") || "";

      if (gender !== "MALE") {
        throw new Error("TTS voice validation failed: male voice was not confirmed");
      }
      if (!/^audio\//i.test(contentType)) {
        throw new Error("TTS response is not an audio stream");
      }

      const audioBlob = await response.blob();
      if (thisSequence !== sequence) return false;
      if (!audioBlob.size) throw new Error("TTS returned an empty audio file");

      currentObjectUrl = URL.createObjectURL(audioBlob);
      currentAudio = new Audio(currentObjectUrl);
      currentAudio.preload = "auto";
      currentAudio.volume = 1;

      currentAudio.onended = () => {
        if (thisSequence === sequence) releaseAudio();
      };
      currentAudio.onerror = () => {
        if (thisSequence === sequence) releaseAudio();
      };

      const playback = currentAudio.play();
      voicePlaybackActive = true;
      notifyVoiceState(true);
      await playback;
      if (thisSequence !== sequence || !currentAudio || currentAudio.ended) {
        if (thisSequence === sequence) releaseAudio();
        return false;
      }
      console.info("[Albamen TTS] Chatterbox male voice:", voice || "validated");
      return true;
    } catch (error) {
      if (thisSequence === sequence) releaseAudio();
      console.warn("[Albamen TTS] Self-hosted male voice failed; browser fallback is disabled:", error.message || error);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  window.albamenSpeak = albamenSpeak;
  window.albamenStopSpeaking = albamenStopSpeaking;
  window.albamenIsSpeaking = () => speaking;
  window.albamenIsVoicePlaying = () => voicePlaybackActive;

  console.info("[Albamen TTS] Chatterbox Multilingual V3 male-only module loaded.");
})();
