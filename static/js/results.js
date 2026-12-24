(() => {
  const root = document.querySelector("#sb-results");
  if (!root) return;

  // Rows from the controlled benchmark table. Strings preserve reported precision.
  // Backbone, family, FPS, LoveDA [mIoU, OA, F1, U→R, R→U], Potsdam [mIoU, OA, F1].
  const backbones = [
    ["DeepLabv3", "CNN", "18.52", "43.01", "59.14", "64.20", "30.36", "39.98", "75.09", "89.06", "84.44"],
    ["UNetFormer", "Transformer", "40.60", "48.61", "65.04", "63.99", "34.56", "44.84", "74.99", "89.12", "84.46"],
    ["VMamba-Tiny", "SSM", "18.44", "55.19", "72.15", "70.30", "35.42", "53.19", "77.06", "90.16", "86.06"],
    ["VMamba-Small", "SSM", "10.50", "55.66", "73.49", "70.69", "40.62", "53.52", "77.59", "90.43", "86.46"],
    ["VMamba-Base", "SSM", "7.77", "55.61", "72.89", "70.54", "35.82", "55.50", "77.43", "90.61", "86.19"],
    ["MambaVision-T", "SSM", "40.83", "54.39", "71.00", "69.88", "38.12", "53.89", "76.59", "90.01", "85.65"],
    ["MambaVision-T2", "SSM", "34.87", "54.93", "72.24", "69.97", "38.17", "51.02", "76.65", "90.00", "85.72"],
    ["MambaVision-S", "SSM", "30.19", "53.71", "71.19", "69.07", "39.47", "53.46", "76.77", "90.13", "85.77"],
    ["MambaVision-B", "SSM", "17.72", "55.17", "72.42", "70.43", "40.24", "51.96", "77.08", "90.27", "86.03"],
    ["MambaVision-L", "SSM", "8.64", "55.25", "72.79", "70.39", "38.53", "54.01", "77.07", "90.30", "85.98"],
    ["MambaVision-L2", "SSM", "7.83", "54.97", "71.54", "70.17", "41.74", "54.62", "76.89", "90.18", "85.85"],
    ["Spatial-Mamba-T", "SSM", "25.76", "45.56", "65.31", "61.85", "33.10", "45.30", "68.23", "84.78", "79.46"],
    ["Spatial-Mamba-S", "SSM", "17.64", "46.54", "65.57", "62.88", "29.72", "43.71", "69.21", "85.48", "80.18"],
    ["Spatial-Mamba-B", "SSM", "10.97", "48.03", "66.35", "64.19", "35.23", "46.55", "70.00", "85.92", "80.81"]
  ];
  const columns = {
    loveda: { miou: 3, oa: 4, f1: 5, ur: 6, ru: 7, fps: 2 },
    potsdam: { miou: 8, oa: 9, f1: 10, fps: 2 }
  };
  const labels = {
    miou: "mIoU (%)",
    f1: "F1 (%)",
    oa: "OA (%)",
    fps: "Throughput (img/s)",
    ur: "Urban → Rural (%)",
    ru: "Rural → Urban (%)"
  };
  const splitNotes = {
    loveda: "Train on both domains and evaluate on the combined validation set.",
    potsdam: "ISPRS Potsdam uses 24 training tiles and 14 validation tiles.",
    ur: "Train on Urban and evaluate on Rural without adaptation. Scores are mIoU.",
    ru: "Train on Rural and evaluate on Urban without adaptation. Scores are mIoU.",
    fps: "Inference on NVIDIA Quadro GV100 at 512 × 512, batch size 4, FP32."
  };
  let dataset = "loveda";
  let metric = "miou";
  const chart = root.querySelector(".sb-rank");
  const rows = new Map([...chart.children].map(row => [row.dataset.backbone, row]));
  const axis = root.querySelector(".sb-axis");
  const metricControls = [...root.querySelectorAll("button[data-metric]")];
  const datasetControls = [...root.querySelectorAll("button[data-dataset]")];

  function update() {
    const column = columns[dataset][metric];
    const maximum = metric === "fps" ? 50 : 100;
    const sorted = [...backbones].sort((a, b) => Number(b[column]) - Number(a[column]));
    const datasetLabel = dataset === "loveda" ? "LoveDA" : "Potsdam";
    const chartLabel = metric === "fps" ? labels.fps : datasetLabel + " · " + labels[metric];

    let rank = 1;
    sorted.forEach((backbone, index) => {
      const score = backbone[column];
      const row = rows.get(backbone[0]);
      if (index && score !== sorted[index - 1][column]) rank = index + 1;

      row.querySelector(".sb-rank-number").textContent = rank;
      row.querySelector(".sb-value").textContent = score;
      row.querySelector(".sb-fill").style.setProperty("--sb-value", Number(score) / maximum);
      row.classList.toggle("sb-leading", rank === 1);
      chart.append(row);
    });

    chart.setAttribute("aria-label", "Backbone ranking by " + chartLabel);
    root.querySelector(".sb-chart-mode").textContent = chartLabel;
    root.querySelector(".sb-scope").textContent = splitNotes[metric] || splitNotes[dataset];
    axis.children[1].textContent = maximum / 2;
    axis.children[2].textContent = maximum;
    metricControls.forEach(button => button.setAttribute("aria-pressed", button.dataset.metric === metric));
    datasetControls.forEach(button => button.setAttribute("aria-pressed", button.dataset.dataset === dataset));
  }

  metricControls.forEach(button => {
    button.addEventListener("click", () => {
      metric = button.dataset.metric;
      if (metric === "ur" || metric === "ru") dataset = "loveda";
      update();
      if (button.closest(".sb-shifts") && chart.getBoundingClientRect().top < 0) {
        root.querySelector(".sb-ranking").scrollIntoView({ block: "nearest" });
      }
    });
  });
  datasetControls.forEach(button => {
    button.addEventListener("click", () => {
      dataset = button.dataset.dataset;
      if (metric === "ur" || metric === "ru") metric = "miou";
      update();
    });
  });
  root.querySelectorAll(".sb-pills, .sb-shifts").forEach(group => group.hidden = false);
})();
