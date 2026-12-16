try {
  if (localStorage.getItem("wreg-theme") === "dark") document.documentElement.dataset.theme = "dark";
} catch { /* Storage is optional. */ }
