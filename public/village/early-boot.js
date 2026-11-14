document.documentElement.classList.add("village-mode");
setTimeout(() => {
  if (!document.documentElement.dataset.villageBoot) {
    document.documentElement.classList.remove("village-mode");
  }
}, 15000);
