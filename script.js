// Opens any image inside a "zoom" button in a larger view.
const viewer = document.querySelector("#viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = viewer.querySelector("p");

document.querySelectorAll(".zoom").forEach((button) => {
  const image = button.querySelector("img");
  button.setAttribute("aria-label", "Enlarge image: " + image.alt);

  button.addEventListener("click", () => {
    const caption = button.parentElement.querySelector("figcaption");
    viewerImage.src = image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = button.dataset.caption || (caption ? caption.innerText : "");
    viewer.showModal();
  });
});

viewer.querySelector(".close").addEventListener("click", () => viewer.close());

// Clicking the dark area outside the image also closes it.
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});
