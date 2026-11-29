import os
import uuid

import numpy as np
from PIL import Image

import folder_paths


def _to_pil(tensor):
    frame = tensor[0].detach().cpu().numpy()
    frame = np.nan_to_num(frame, nan=0.0, posinf=1.0, neginf=0.0)
    frame = (np.clip(frame, 0.0, 1.0) * 255.0).round().astype(np.uint8)

    if frame.ndim == 2:
        return Image.fromarray(frame, mode="L").convert("RGB")
    if frame.shape[-1] == 1:
        return Image.fromarray(frame[..., 0], mode="L").convert("RGB")
    if frame.shape[-1] == 4:
        return Image.fromarray(frame, mode="RGBA").convert("RGB")
    return Image.fromarray(frame[..., :3], mode="RGB")


class ImageComparisonSlider:
    CATEGORY = "image/viewers"
    FUNCTION = "compare"
    RETURN_TYPES = ()
    OUTPUT_NODE = True
    DESCRIPTION = "Compare two images with an interactive wipe slider in the node."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image_a": ("IMAGE",),
                "image_b": ("IMAGE",),
            }
        }

    @staticmethod
    def _save_preview(image):
        filename = f"image_compare_{uuid.uuid4().hex}.png"
        image.save(os.path.join(folder_paths.get_temp_directory(), filename), format="PNG")
        return {"filename": filename, "subfolder": "", "type": "temp"}

    def compare(self, image_a, image_b):
        first = _to_pil(image_a)
        second = _to_pil(image_b)
        comparison = {
            "a": self._save_preview(first),
            "b": self._save_preview(second),
            "width": first.width,
            "height": first.height,
        }
        return {"ui": {"comparison_slider": [comparison]}, "result": ()}


NODE_CLASS_MAPPINGS = {"ComfyUIImageComparisonSlider": ImageComparisonSlider}
NODE_DISPLAY_NAME_MAPPINGS = {"ComfyUIImageComparisonSlider": "Comparar Imagens · Slider"}
WEB_DIRECTORY = "./web"
