"use strict";

const STORAGE_KEY = "infipre-journal-posts-v1";
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const starterPosts = [
  {
    id: "building-with-intention",
    title: "Building with intention in a world that moves fast",
    author: "The Infipre Team",
    category: "Perspectives",
    excerpt: "Good work starts with a better question: what should the future feel like for the people in it?",
    body: "We live in a moment that prizes speed. But moving quickly and moving meaningfully aren't always the same thing.\n\nAt Infipre, we believe the best ideas begin with paying attention: to people, to the details that are easy to miss, and to the possibilities hidden inside a challenge. Intention helps turn that curiosity into something useful.\n\nIt shapes the questions we ask, the choices we make, and the experiences we create together. The result isn't simply progress for progress's sake. It's a thoughtful step toward something better.",
    date: "2026-06-18",
    image: "",
    featured: true
  },
  {
    id: "small-steps-real-change",
    title: "Small steps, real change",
    author: "The Infipre Team",
    category: "Ideas",
    excerpt: "Big transformations rarely start big. They start with one useful thing, done thoughtfully.",
    body: "Change can feel like a mountain when we focus only on the summit. A more useful approach is to find the first step that makes a difference.\n\nThat might be asking a new question, testing an assumption, or making a process a little clearer for someone else. Small steps create room to learn, adjust, and build confidence along the way.\n\nProgress is not always a straight line. It is a practice of noticing what works and being willing to move forward.",
    date: "2026-05-27",
    image: "",
    featured: false
  },
  {
    id: "curiosity-at-work",
    title: "A little more curiosity changes everything",
    author: "The Infipre Team",
    category: "Culture",
    excerpt: "The questions we make space for can open up a whole new way of seeing a familiar problem.",
    body: "Curiosity is more than wanting to know what happens next. It is the willingness to look at a familiar challenge from a different angle.\n\nWhen we listen first and stay open to unexpected answers, we create space for better ideas. That habit makes collaboration more generous and solutions more grounded in real needs.\n\nWe are learning to make curiosity part of the work, every day.",
    date: "2026-04-09",
    image: "",
    featured: false
  },
  {
    id: "designing-for-people",
    title: "Start with people. The rest follows.",
    author: "The Infipre Team",
    category: "Perspectives",
    excerpt: "A thoughtful experience is built around the people who use it—not just the tools that make it possible.",
    body: "Technology can do remarkable things. But a solution only becomes valuable when it works for the people on the other side of it.\n\nStarting with people means understanding the moments that matter to them and keeping those needs in view as ideas become real. It sounds simple, but it changes the details—and the details are where a good experience comes to life.\n\nThe best work is a conversation between what is possible and what is genuinely helpful.",
    date: "2026-03-14",
    image: "",
    featured: false
  }
];

const elements = {
  featured: document.querySelector("#featured-slot"),
  grid: document.querySelector("#story-grid"),
  filters: document.querySelector("#filter-row"),
  search: document.querySelector("#search-input"),
  empty: document.querySelector("#empty-state"),
  dialog: document.querySelector("#editor-dialog"),
  reader: document.querySelector("#reader-dialog"),
  form: document.querySelector("#editor-form"),
  title: document.querySelector("#editor-title"),
  error: document.querySelector("#form-error"),
  toast: document.querySelector("#toast")
};

let posts;
let activeCategory = "All stories";
let toastTimeout;
let currentImage = "";
let previewObjectUrl = "";

function readPosts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return starterPosts.map((post) => ({ ...post }));
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.some((post) => !isValidPost(post))) {
      throw new Error("Saved posts have an unexpected format.");
    }
    return parsed;
  } catch (error) {
    console.error("Could not load Infipre journal posts.", error);
    showToast("Could not load saved stories. Check browser storage settings and reload.");
    return starterPosts.map((post) => ({ ...post }));
  }
}

function isValidPost(post) {
  return post && typeof post.id === "string" &&
    typeof post.title === "string" && typeof post.author === "string" &&
    typeof post.category === "string" && typeof post.excerpt === "string" &&
    typeof post.body === "string" && typeof post.date === "string" &&
    typeof post.image === "string";
}

function savePosts(nextPosts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPosts));
    posts = nextPosts;
    return true;
  } catch (error) {
    console.error("Could not save Infipre journal posts.", error);
    showToast("Could not save this story. Check available browser storage and try again.");
    return false;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function visualMarkup(post, index, featured) {
  const tone = `tone-${(index % 4) + 1}`;
  const image = post.image
    ? `<img src="${escapeHTML(post.image)}" alt="" loading="lazy">`
    : `<span class="visual-sun"></span><span class="visual-shape"></span><span class="visual-mark" aria-hidden="true">i.</span>`;
  return `<div class="${featured ? "featured-visual" : `story-visual ${tone}`}">${image}</div>`;
}

function metadataMarkup(post) {
  return `<div class="story-meta"><span class="category-label">${escapeHTML(post.category)}</span><span class="meta-dot"></span><time datetime="${escapeHTML(post.date)}">${escapeHTML(formatDate(post.date))}</time></div>`;
}

function storyActions(post) {
  return `<div class="card-actions"><button class="card-action" type="button" data-action="read" data-id="${escapeHTML(post.id)}" aria-label="Read ${escapeHTML(post.title)}">Read</button><button class="card-action" type="button" data-action="edit" data-id="${escapeHTML(post.id)}" aria-label="Edit ${escapeHTML(post.title)}">Edit</button><button class="card-action" type="button" data-action="delete" data-id="${escapeHTML(post.id)}" aria-label="Delete ${escapeHTML(post.title)}">Delete</button></div>`;
}

function renderFilters() {
  const categories = ["All stories", ...new Set(posts.map((post) => post.category.trim()).filter(Boolean))];
  if (!categories.includes(activeCategory)) activeCategory = "All stories";
  elements.filters.replaceChildren();
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `filter-chip${category === activeCategory ? " selected" : ""}`;
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === activeCategory));
    button.addEventListener("click", () => {
      activeCategory = category;
      render();
    });
    elements.filters.append(button);
  });
}

function render() {
  renderFilters();
  const searchTerm = elements.search.value.trim().toLocaleLowerCase();
  const filtered = posts
    .filter((post) => activeCategory === "All stories" || post.category.trim() === activeCategory)
    .filter((post) => !searchTerm || [post.title, post.author, post.category, post.excerpt, post.body]
      .some((value) => value.toLocaleLowerCase().includes(searchTerm)))
    .sort((a, b) => b.date.localeCompare(a.date));
  const featured = filtered.find((post) => post.featured) || filtered[0];
  const remaining = filtered.filter((post) => post.id !== (featured && featured.id));

  elements.featured.replaceChildren();
  elements.grid.replaceChildren();
  elements.empty.hidden = filtered.length !== 0;
  if (!featured) return;

  const featuredIndex = posts.findIndex((post) => post.id === featured.id);
  elements.featured.innerHTML = `
    <article class="featured-card">
      ${visualMarkup(featured, featuredIndex, true)}
      <div class="featured-copy">
        ${metadataMarkup(featured)}
        <h3>${escapeHTML(featured.title)}</h3>
        <p>${escapeHTML(featured.excerpt)}</p>
        <div class="card-footer">
          <span>By ${escapeHTML(featured.author)}</span>
          ${storyActions(featured)}
        </div>
      </div>
    </article>`;

  elements.grid.innerHTML = remaining.map((post) => {
    const index = posts.findIndex((item) => item.id === post.id);
    return `
      <article class="story-card">
        ${visualMarkup(post, index, false)}
        <div class="story-card-copy">
          ${metadataMarkup(post)}
          <h3>${escapeHTML(post.title)}</h3>
          <p>${escapeHTML(post.excerpt)}</p>
          <div class="card-footer">
            <span>${escapeHTML(post.author)}</span>
            ${storyActions(post)}
          </div>
        </div>
      </article>`;
  }).join("");
}

function openEditor(post) {
  elements.form.reset();
  elements.error.hidden = true;
  document.querySelector("#post-id").value = post ? post.id : "";
  document.querySelector("#post-title").value = post ? post.title : "";
  document.querySelector("#post-author").value = post ? post.author : "";
  document.querySelector("#post-category").value = post ? post.category : "";
  document.querySelector("#post-excerpt").value = post ? post.excerpt : "";
  document.querySelector("#post-body").value = post ? post.body : "";
  currentImage = post ? post.image : "";
  updateImagePreview(currentImage, currentImage ? "Current cover image" : "");
  elements.title.textContent = post ? "Edit your story" : "Write a story";
  elements.dialog.showModal();
  document.querySelector("#post-title").focus();
}

function updateImagePreview(src, caption) {
  const preview = document.querySelector("#image-preview");
  const image = document.querySelector("#image-preview-img");
  if (previewObjectUrl && src !== previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = "";
  }
  preview.hidden = !src;
  image.src = src;
  document.querySelector("#image-preview-caption").textContent = caption;
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected image could not be read."));
    });
    reader.addEventListener("error", () => reject(reader.error || new Error("The selected image could not be read.")));
    reader.readAsDataURL(file);
  });
}

function openReader(post) {
  document.querySelector("#reader-meta").innerHTML = metadataMarkup(post);
  document.querySelector("#reader-title").textContent = post.title;
  document.querySelector("#reader-byline").textContent = `By ${post.author}`;
  const body = document.querySelector("#reader-body");
  body.replaceChildren(...post.body.split(/\n\s*\n/).map((paragraphText) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = paragraphText;
    return paragraph;
  }));
  document.querySelector("#reader-edit-button").dataset.id = post.id;
  elements.reader.showModal();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 3200);
}

document.querySelector("#new-post-button").addEventListener("click", () => openEditor(null));
document.querySelector("#close-dialog-button").addEventListener("click", () => elements.dialog.close());
document.querySelector("#cancel-button").addEventListener("click", () => elements.dialog.close());
document.querySelector("#close-reader-button").addEventListener("click", () => elements.reader.close());
document.querySelector("#reader-done-button").addEventListener("click", () => elements.reader.close());
document.querySelector("#reader-edit-button").addEventListener("click", (event) => {
  const post = posts.find((item) => item.id === event.currentTarget.dataset.id);
  elements.reader.close();
  if (post) openEditor(post);
});
document.querySelector("#post-image").addEventListener("change", (event) => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    input.value = "";
    elements.error.textContent = "Choose a valid image file.";
    elements.error.hidden = false;
    updateImagePreview(currentImage, currentImage ? "Current cover image" : "");
    return;
  }
  if (file.size > MAX_IMAGE_SIZE) {
    input.value = "";
    elements.error.textContent = "Choose an image no larger than 2 MB.";
    elements.error.hidden = false;
    updateImagePreview(currentImage, currentImage ? "Current cover image" : "");
    return;
  }
  elements.error.hidden = true;
  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl = URL.createObjectURL(file);
  updateImagePreview(previewObjectUrl, `Selected: ${file.name}`);
});
document.querySelector("#remove-image-button").addEventListener("click", () => {
  document.querySelector("#post-image").value = "";
  currentImage = "";
  updateImagePreview("", "");
  elements.error.hidden = true;
});
elements.search.addEventListener("input", render);
document.querySelector("#current-year").textContent = String(new Date().getFullYear());

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const post = posts.find((item) => item.id === button.dataset.id);
  if (!post) return;
  if (button.dataset.action === "read") {
    openReader(post);
  } else if (button.dataset.action === "edit") {
    openEditor(post);
  } else if (button.dataset.action === "delete") {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    const nextPosts = posts.filter((item) => item.id !== post.id);
    if (savePosts(nextPosts)) {
      render();
      showToast("Story deleted.");
    }
  }
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;
  const formData = new FormData(elements.form);
  const existingId = String(formData.get("id") || document.querySelector("#post-id").value);
  const oldPost = posts.find((post) => post.id === existingId);
  const imageFile = document.querySelector("#post-image").files[0];
  const saveButton = elements.form.querySelector('button[type="submit"]');
  saveButton.disabled = true;
  elements.error.hidden = true;
  let image = currentImage;
  try {
    if (imageFile) image = await readImageFile(imageFile);
  } catch (error) {
    console.error("Could not read the selected cover image.", error);
    elements.error.textContent = "Could not read the selected image. Choose it again and try.";
    elements.error.hidden = false;
    saveButton.disabled = false;
    return;
  }
  const post = {
    id: existingId || (window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `story-${Date.now()}-${Math.random().toString(36).slice(2)}`),
    title: String(formData.get("title")).trim(),
    author: String(formData.get("author")).trim(),
    category: String(formData.get("category")).trim(),
    excerpt: String(formData.get("excerpt")).trim(),
    body: String(formData.get("body")).trim(),
    image,
    date: new Date().toISOString().slice(0, 10),
    featured: oldPost ? oldPost.featured : false
  };

  if (Object.values(post).some((value) => typeof value === "string" && !value && value !== post.image)) {
    elements.error.textContent = "Please complete all required fields.";
    elements.error.hidden = false;
    saveButton.disabled = false;
    return;
  }
  const nextPosts = oldPost
    ? posts.map((item) => item.id === oldPost.id ? post : item)
    : [post, ...posts];
  if (!savePosts(nextPosts)) {
    saveButton.disabled = false;
    return;
  }
  elements.dialog.close();
  saveButton.disabled = false;
  render();
  showToast(oldPost ? "Story updated." : "Your story has been added.");
});

posts = readPosts();
render();
