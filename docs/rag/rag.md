# Retrieval-Augmented Generation
### By [Anthony Réveillac](https://anthonyreveillac.github.io/Web-Site/)

## Course slides

<iframe src="slides/index.html" width="100%" style="aspect-ratio: 1280 / 760; border: 1px solid #ddd;" allow="fullscreen" allowfullscreen></iframe>

<a href="slides/index.html" target="_blank">Open the slides in a new tab</a>

The course is also available as a [web page](https://anthonyreveillac.github.io/Web-Site/Teaching/RAG%20in%20a%20nutshell/).

## Practical sessions

To get a notebook on your machine, open its GitHub link and click *Download raw file* (the ⤓ button at the top right of the file).

1. **RAG in a nutshell:** build a RAG from scratch (foundation model, embedding model, splitter, retriever), then evaluate it and improve it with reranking.
   [GitHub](https://github.com/DavidBert/AIF/blob/main/rag/AIF_RAG1.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/rag/AIF_RAG1.ipynb)<br>
   The notebook needs three folders next to it: [Docs](https://github.com/DavidBert/AIF/tree/main/rag/Docs), [Docs2](https://github.com/DavidBert/AIF/tree/main/rag/Docs2) and [solutions](https://github.com/DavidBert/AIF/tree/main/rag/solutions). The solutions are given in the notebook: each cell to complete ends with a commented `# %load solutions/...` line, uncomment it and run the cell twice.
2. **Multimodal retrieval:** encode texts and movie posters with CLIP, index them with ANNOY, and search images from a text or from an image.
   [GitHub](https://github.com/DavidBert/AIF/blob/main/rag/AIF_RAG2.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/rag/AIF_RAG2.ipynb)<br>
   The notebook downloads the [movie posters dataset](https://drive.google.com/file/d/1-1OSGlN2EOqyZuehBgpgI8FNOtK-caYf/view?usp=sharing) (the one of the project) into an `Images` folder next to it.

### On Colab

Use a GPU runtime (*Runtime → Change runtime type → T4 GPU*). Run this cell first to get the folders and the dependencies:

```python
# Lab 1: Docs, Docs2 and solutions folders
!git clone --depth 1 --filter=blob:none --sparse https://github.com/DavidBert/AIF.git
!cd AIF && git sparse-checkout set rag
!cp -r AIF/rag/Docs AIF/rag/Docs2 AIF/rag/solutions .

# Lab 2: ANNOY (the images are downloaded by the notebook)
!pip install -q annoy
```

### On your machine

A conda environment for both labs: [environment.yml](https://github.com/DavidBert/AIF/blob/main/rag/environment.yml). The instructions are at the top of the file. The models are downloaded from Hugging Face the first time the notebooks run (about 8 GB).
