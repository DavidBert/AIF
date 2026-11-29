# 🎬 Final Project — AI Tools for a Movie Streaming Platform

Welcome to the **Final Project Presentation Page**!  

In this document, you’ll find the complete instructions for the final project you’ll complete during the course.  

The goal of this project is to apply the knowledge you’ve gained to a **real-world problem**:  
> Integrating AI tools into a movie streaming platform.

---

## Project Overview

You are a **data scientist** working for a movie streaming platform.  
Your task is to automate catalog management and enhance the overall user experience using AI.

You will be responsible for:

- **Automating genre classification** of movies based on their posters or plots.  
- **Validating uploaded posters** to ensure they are actual movie posters.  
- **Recommending similar movies** based on their plots and on their posters.  
- **Helping users discover movies** they might like through natural language interaction.  

The project is split into **five parts**. Each part comes after the course module that gives you the tools to build it.

You will:

- Deploy your tools as a **REST API**.  
- Create a **web interface** for user interaction.  
- **Containerize** both components using Docker.  
- **Deploy them to a cloud provider** for public access.  

---

## Part 1 — Predicting Movie Genre from Posters

You will be provided with a dataset of movie posters and their genres.  
Download it here: [Movie Posters Dataset](https://drive.google.com/file/d/1-1OSGlN2EOqyZuehBgpgI8FNOtK-caYf/view?usp=sharing)

Your goal: **Train a model** that predicts a movie’s genre from its poster.

> ⚠️ Note: Do not worry too much about your model performance, the goal is to make it work and be able to deploy it as an API. Each movie is assigned only one genre for simplicity. This makes the task easier to implement, but possibly more confusing for the model.

By this point, you should know how to:
- Use **Docker**
- Create a **Flask REST API**
- Deploy a docker image on a cloud provider

### ✅ Steps

1. Train your model using the dataset.  
2. Save the model weights (ensure CPU compatibility).  
3. Create a **Flask REST API** that predicts movie genres from posters.  
4. Build a **Gradio web interface** to interact with the API.  
5. Test everything locally.  
6. Create a **Docker image** for the API and web interface.  
7. Test the image locally.  
8. Deploy it to a **cloud provider** and verify functionality.  
9. Push all code and Docker files to **GitHub**.  

---

## Part 2 — Validating Movie Posters

Sometimes, uploaded images are **not real movie posters** and must be rejected.  
You will extend your application to detect whether an image is a valid movie poster.

### ✅ Steps

1. Choose and implement a method to verify that an image is a movie poster.  
2. Add a **new API route** for this validation.  
3. Add a **new button** in the web interface for poster validation.  
4. Update the Docker configuration and rebuild the image.  
5. Test locally.  
6. Deploy to the cloud and verify it works.  
7. Push all code and Docker files to **GitHub**.  

---

## Part 3 — Predicting Genre and Recommending Movies from Plots

If a poster is unavailable or invalid, you can use the **movie plot** to predict its genre. Plots are also a natural way to **recommend similar movies**.

You will be provided with a dataset of movie plots corresponding to the movie posters dataset (the `movie_poster_path` column links each plot to its poster).
Download it here: [Movie plots Dataset](https://drive.google.com/file/d/1YHwaHYHSqv11_vqQpa7z1CO892B3431p/view?usp=sharing)

> ⚠️ These plots are AI generated: they are not very good, and they quite likely do not reflect the real movie plot. Some movies appear twice.

By this point, you should know how to (NLP sessions 1 and 2):
- Classify texts with **bag-of-words / TF-IDF** models and with a **fine-tuned Transformer** (DistilBERT).
- Compute **sentence embeddings** and search them with an **Annoy index** (Part 3 of the second NLP practical session).

### ✅ Steps

1. Train a model to predict movie genres from plots. **Compare at least two approaches** seen in class (for instance TF-IDF + logistic regression and a fine-tuned DistilBERT) on a held-out test set. Report accuracy and macro-F1 (the genres are imbalanced) in your README, and justify the model you deploy (performance, size, inference time on a CPU).
2. Compute the embeddings of all plots with a **sentence-embedding model** (e.g. `sentence-transformers/all-MiniLM-L6-v2`) and store them in an **Annoy index** (FAISS is also accepted). Save, next to the index, a file mapping each index id to its movie (poster path, genre, plot).
3. Add API routes to:
   - Predict the genre from a plot.  
   - Recommend the *k* movies whose plots are the most similar to a given plot (or free-text description).  
4. Add to the web interface:
   - A text box with a button for genre prediction and a button for recommendations.  
   - Display the posters of the recommended movies.  
5. Update the Docker configuration, rebuild the image, and test locally.  
6. Deploy to the cloud and verify everything works.  
7. Push all code and Docker files to **GitHub**.  

> 💡 Optional: You may deploy the index in a **separate container** for scalability ([help on Docker Compose and Annoy](Docker_compose_annoy.md)).  
> This is good practice but **not required**: you won't be penalized for keeping everything in a single container.

---

## Part 4 — Recommending Movies from their Posters: CNN vs CLIP

Users who like a movie may want movies with a similar poster. But "similar" can mean two things: posters that **look alike** (colors, composition, textures) or posters that **are about the same thing** (a spaceship, a haunted house, a couple). You will build both and compare them.

- A **CNN** pretrained on ImageNet (MobileNetV3) describes what an image looks like.
- **CLIP** (Modern Computer Vision session) embeds images in a space shared with text, closer to what an image means. It can also search posters with a text query.

Some pointers:
- With `torchvision`, an image embedding is the output of the convolutional part of the network after global average pooling, before the classifier.
- With Hugging Face `transformers`, `CLIPModel` has a method to embed images and another to embed texts (e.g. `openai/clip-vit-base-patch32`). Both land in the same space, so a text query can search an index of images.
- Normalize your embeddings and use the **angular** metric in Annoy, as in the NLP session.

### ✅ Steps

1. Compute the poster embeddings with **MobileNetV3** and with **CLIP**, and store them in **two Annoy indexes**, with the file mapping ids to movies.
2. **Compare the two models** in your README:
   - the **genre agreement at 10** of each model (the fraction of the 10 nearest neighbors that share the genre of the query poster), compared with random neighbors;
   - **three query posters** for which the two models disagree, with their recommendations, and your interpretation.
3. Add API routes to:
   - Recommend the *k* movies with the most similar posters to an uploaded poster, with a parameter to choose the model (`mobilenet` or `clip`).  
   - Search posters with a **text query** (CLIP only).  
4. Add to the web interface:
   - A poster upload that shows the recommendations of **both models side by side**.  
   - A text box to search posters.  
5. Update the Docker configuration (use the **CPU build of PyTorch** to keep your image small), rebuild the image, and test locally.  
6. Deploy to the cloud and verify everything works.  
7. Push all code and Docker files to **GitHub**.  

---

## Part 5 — Natural Language Movie Discovery (RAG)

In this final part, users will be able to **find movies they might like** by chatting with the platform in **natural language**, e.g. *"I want a funny movie about a road trip, with a colorful poster"*. Take inspiration from the practical sessions on **Retrieval-Augmented Generation**.

### ✅ Steps

1. **Retrieve** candidate movies for the user's request with the indexes you already have:
   - the **plot index** (sentence embeddings) for what the movie is about;
   - the **CLIP poster index** for what the poster shows.
   > Why not encode the plots with CLIP? Its text encoder truncates inputs to 77 tokens and was trained on short image captions, not on paragraphs.
2. **Combine** the two lists of candidates into one ranking (for instance with [reciprocal rank fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf), or by normalizing and adding the scores). Explain your choice in the README.
3. **Generate** the answer with an LLM: give it the user's request and the retrieved movies (genre, plot), and ask it to recommend only movies from this list and to explain why. You may run a small open model (e.g. the Qwen3 models of the RAG session) or call an LLM API.
4. Add an API route for the conversation, and a **chat interface** (e.g. `gr.ChatInterface`) that also displays the posters of the recommended movies.
5. Never put API keys in your repository or in your Docker image: pass them as **environment variables** (or secrets of your cloud provider).
6. Update the Docker configuration, rebuild the image, test locally, deploy to the cloud, and push everything to **GitHub**.

---

## ⚙️ General Instructions

- 👥 Work in **groups of 4–5 students**.  
- 🗂️ Use a **single GitHub repository** for the project.  
- 🧾 Include a **clear README** explaining how to run the project locally.  
- 🌱 Use **Git throughout the project** — create at least one branch per part.  
- 💻 The web application must be **fully functional** for project validation.  
- ☁️ Do **not store model weights or datasets** in the repository.  
  - Host them on a cloud service (e.g., Google Drive).  
  - Your Dockerfile should **download them at runtime** if needed.  
  - The same applies to your **Annoy indexes**: host them, or build them into your Docker image, but do not commit them.  

---

##  Evaluation Criteria

Each of the five parts is worth **5 points** (the total is then scaled to 20), distributed as follows:

| Criterion | Points |
|------------|--------|
| Working API deployed on a cloud provider | 2 pts |
| Working web interface deployed on a cloud provider | 1 pt |
| Clean and well-documented code | 1 pt |
| Proper Git usage (branches, commits, etc.) | 1 pt |

> ⚠️ Every group member must actively contribute to the project and be able to explain their work.  
> Commit history and code contributions will be reviewed to verify participation.

---

### Good luck, and have fun building your AI augmented movie platform!
