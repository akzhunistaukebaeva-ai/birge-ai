"""
Бірге AI — қазақша дыбыстау жұмысшысы.
Модель: ISSAI KazakhTTS / KazakhTTS2 негізіндегі Piper дауысы (kk-issai-high),
Назарбаев университетінің Ақылды жүйелер және жасанды интеллект институты (ISSAI), CC BY 4.0.

Хаттама: stdin-ге бір жолға бір JSON:
  {"id": "...", "text": "...", "speaker": 3, "length_scale": 1.05, "out": "/path/file.wav"}
stdout-қа жауап: {"id": "...", "ok": true, "duration": 4.91} немесе {"id": "...", "ok": false, "error": "..."}
Модель бір рет жүктеледі, сондықтан келесі сұраулар жылдам орындалады.
"""
import json
import os
import sys
import wave
import warnings

warnings.filterwarnings("ignore")

try:
    from piper_tts import PiperVoice, SynthesisConfig  # type: ignore
except Exception:  # ескі атау
    from piper import PiperVoice, SynthesisConfig  # type: ignore


def main() -> None:
    model = sys.argv[1]
    voice = PiperVoice.load(model)
    speakers = voice.config.speaker_id_map if hasattr(voice.config, "speaker_id_map") else {}
    print(json.dumps({"ready": True, "speakers": speakers, "sample_rate": voice.config.sample_rate}), flush=True)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        req = {}
        try:
            req = json.loads(line)
            out = req["out"]
            tmp = out + ".part"
            cfg = SynthesisConfig(
                speaker_id=int(req.get("speaker", 0)),
                length_scale=float(req.get("length_scale", 1.0)),
                noise_scale=0.6,
                noise_w_scale=0.8,
                sentence_silence=0.25,
            )
            with wave.open(tmp, "wb") as wf:
                voice.synthesize_wav(req["text"], wf, syn_config=cfg)
            os.replace(tmp, out)
            with wave.open(out, "rb") as rf:
                dur = rf.getnframes() / float(rf.getframerate())
            print(json.dumps({"id": req.get("id"), "ok": True, "duration": round(dur, 3)}), flush=True)
        except Exception as e:  # noqa: BLE001
            print(json.dumps({"id": req.get("id"), "ok": False, "error": str(e)[:300]}), flush=True)


if __name__ == "__main__":
    main()
