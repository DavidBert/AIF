# Modern Computer Vision: from Vision Transformers to vision-language models

## Course slides

<iframe src="slides/index.html" width="100%" style="aspect-ratio: 16 / 9; border: 1px solid #ddd;" allow="fullscreen" allowfullscreen></iframe>

<a href="slides/index.html" target="_blank">Open the slides in a new tab</a>

## Practical session

Three notebooks, about one hour each. Run them on Colab with a GPU runtime (*Runtime → Change runtime type → T4 GPU*).

1. **Vision Transformers:** build a ViT from scratch, compare it with a CNN on a small dataset, look inside a pretrained ViT, and train a linear probe on it.
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/vlm/AIF_vision_1_ViT.ipynb)
2. **CLIP:** implement the contrastive loss, build a text-to-image search engine, a zero-shot classifier, and find what CLIP cannot do.
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/vlm/AIF_vision_2_CLIP.ipynb)
3. **Vision-language models:** open SmolVLM, count its image tokens, rewrite its forward pass and decoding loop by hand, and test it where CLIP failed.
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/vlm/AIF_vision_3_VLM.ipynb)
