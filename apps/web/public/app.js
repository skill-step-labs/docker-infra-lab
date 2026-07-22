const output = document.getElementById("output");

async function show(label, promise) {
  output.textContent = `${label}...`;
  try {
    const data = await promise;
    output.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = String(error.message || error);
  }
}

document.getElementById("ping").addEventListener("click", () => {
  show("GET /api/info", fetch("/api/info").then((r) => r.json()));
});

document.getElementById("visit").addEventListener("click", () => {
  show(
    "POST /api/visits + GET /api/visits",
    fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "/" }),
    })
      .then(() => fetch("/api/visits"))
      .then((r) => r.json()),
  );
});
