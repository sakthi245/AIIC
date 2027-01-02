"""Local AI content detector wrapper for AIIC IVP Portal.

Supports two backends:
1. Hugging Face Transformers model (nakas/gpttrace-ettin150-text-v5e) — Layer 1
2. Local gpttrace repo (https://github.com/houtini-ai/ai-detect)
3. Qwen2.5-3B-Instruct — Layer 2 semantic verification (placeholder, model not downloaded yet)

Returns AI probability percentage (0-100). Portal rule: strictly < 15% passes.
"""
import os
import logging
from typing import Optional, Dict, Any
from app.config import settings

logger = logging.getLogger(__name__)

_model = None
_tokenizer = None
_backend = None  # "hf" or "local"
_qwen_available = False  # Set to True when Qwen model is downloaded and wired


def _load_hf_model():
    global _model, _tokenizer, _backend
    try:
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
        model_id = settings.AI_MODEL_ID
        logger.info(f"Loading HF AI model: {model_id} on {settings.AI_DEVICE}")
        _tokenizer = AutoTokenizer.from_pretrained(model_id)
        _model = AutoModelForSequenceClassification.from_pretrained(model_id)
        _model.to(settings.AI_DEVICE)
        _model.eval()
        _backend = "hf"
        logger.info("HF AI model loaded successfully")
    except Exception as e:
        logger.warning(f"HF model load failed: {e}")
        _model = None
        _tokenizer = None


def _load_local_repo():
    global _model, _tokenizer, _backend
    try:
        model_path = settings.AI_MODEL_PATH
        if not os.path.exists(model_path):
            return
        logger.info(f"Local AI repo found at {model_path} (not wired yet)")
    except Exception as e:
        logger.warning(f"Local AI repo load failed: {e}")


def init_ai_detector():
    """Call once at app startup."""
    _load_hf_model()
    if _backend is None:
        _load_local_repo()
    if _backend is None:
        logger.warning("No AI detector backend available — AI check will return placeholder.")
    # Qwen Layer 2 is a placeholder until the model is downloaded
    logger.info("Qwen Layer 2 verification: placeholder (model not downloaded yet)")


def detect_ai_probability(text: str) -> Optional[int]:
    """
    Run AI content detection on the given text (Layer 1).
    Returns an integer 0-100, or None if no backend is available.
    """
    if not text or not text.strip():
        return None

    if _backend == "hf" and _model is not None and _tokenizer is not None:
        try:
            import torch
            inputs = _tokenizer(
                text,
                return_tensors="pt",
                truncation=True,
                max_length=512,
            )
            inputs = {k: v.to(settings.AI_DEVICE) for k, v in inputs.items()}
            with torch.no_grad():
                outputs = _model(**inputs)
                logits = outputs.logits
                probs = torch.softmax(logits, dim=-1)
                ai_prob = float(probs[0][1]) * 100 if probs.shape[-1] > 1 else float(probs[0][0]) * 100
                return min(100, max(0, round(ai_prob)))
        except Exception as e:
            logger.error(f"HF inference error: {e}")
            return None

    if _backend == "local":
        return None

    return None


def run_layer2_qwen_verification(text: str, layer1_pct: int) -> Dict[str, Any]:
    """
    Layer 2: Qwen2.5-3B-Instruct semantic verification.
    Placeholder — returns indeterminate until Qwen model is downloaded and wired.
    """
    return {
        "verdict": None,
        "confidence": None,
        "reasoning": "Qwen model not downloaded yet. Layer 2 verification unavailable.",
        "available": False,
    }


def adjudicate_ai_check(layer1_pct: Optional[int], layer2_result: Dict[str, Any]) -> Dict[str, Any]:
    """
    Three-layer adjudication logic.
    Returns: { final_verdict, final_score, reasoning }
    """
    if layer1_pct is None:
        return {
            "final_verdict": "PENDING",
            "final_score": None,
            "reasoning": "No AI detector backend available.",
        }

    if layer1_pct < 15:
        return {
            "final_verdict": "PASS",
            "final_score": layer1_pct,
            "reasoning": f"Layer 1 (GPTtrace): {layer1_pct}% AI — below 15% threshold.",
        }

    # Layer 1 >= 15%, need Layer 2
    if not layer2_result.get("available"):
        return {
            "final_verdict": "FLAG",
            "final_score": layer1_pct,
            "reasoning": f"Layer 1 (GPTtrace): {layer1_pct}% AI — >= 15% threshold. Layer 2 unavailable, flagged.",
        }

    layer2_verdict = layer2_result.get("verdict")
    if layer2_verdict == "Human":
        return {
            "final_verdict": "PASS",
            "final_score": layer1_pct,
            "reasoning": f"Layer 1: {layer1_pct}% AI, but Layer 2 (Qwen) determined content is human-written — false positive override.",
        }

    if layer2_verdict == "AI":
        return {
            "final_verdict": "FLAG",
            "final_score": layer1_pct,
            "reasoning": f"Layer 1: {layer1_pct}% AI, Layer 2 (Qwen) confirmed AI-generated content.",
        }

    return {
        "final_verdict": "FLAG",
        "final_score": layer1_pct,
        "reasoning": f"Layer 1: {layer1_pct}% AI — >= 15% threshold. Layer 2 inconclusive.",
    }
