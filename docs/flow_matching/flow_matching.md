# Flow matching: from noise to images

## Course slides

### Lecture 1: Flow matching

<iframe src="slides_1/index.html" width="100%" style="aspect-ratio: 16 / 9; border: 1px solid #ddd;" allow="fullscreen" allowfullscreen></iframe>

<a href="slides_1/index.html" target="_blank">Open the slides in a new tab</a>

### Lecture 2: Controlling flow models

<iframe src="slides_2/index.html" width="100%" style="aspect-ratio: 16 / 9; border: 1px solid #ddd;" allow="fullscreen" allowfullscreen></iframe>

<a href="slides_2/index.html" target="_blank">Open the slides in a new tab</a>

## Practical session

Three notebooks. Run them on Colab with a GPU runtime (*Runtime → Change runtime type → T4 GPU*). Each notebook downloads a large model (17 to 27 GB): run its download cell as soon as you open it, the download continues in the background while you work on the first part.

1. **Flow matching from scratch:** train a flow model on a 2D toy dataset, sample with Euler steps, then run the same loop on PRX, a 1.2B-parameter text-to-image model.
   [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP1.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP1.ipynb)<br>
   Solution: [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP1_solution.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP1_solution.ipynb)
2. **Conditioning, guidance and the anatomy of a real model:** implement classifier-free guidance in 2D and on PRX, and open up the transformer.
   [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP2.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP2.ipynb)<br>
   Solution: [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP2_solution.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP2_solution.ipynb)
3. **Controlling a flow model:** image-to-image, inpainting, inversion, and teaching the model a new subject with LoRA.
   [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP3.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/main/flow_matching/FlowMatching_TP3.ipynb)<br>
   Solution: [Download](https://minhaskamal.github.io/DownGit/#/home?url=https://github.com/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP3_solution.ipynb)
   [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/DavidBert/AIF/blob/solutions/flow_matching/FlowMatching_TP3_solution.ipynb)
