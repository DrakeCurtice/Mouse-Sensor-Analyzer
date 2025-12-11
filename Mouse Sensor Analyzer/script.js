let PPI;
const inchesToMeters = 0.0254;
const trackingDuration = 3000; // 3 seconds
const updateInterval = 10; // Update every 10 milliseconds

let lastTime = 0;
let lastX = 0;
let lastY = 0;
let speedData = [];
let tracking = false;

const monitorSelect = document.getElementById("monitorSelect");
const pixelsHorizontalInput = document.getElementById("pixels_horizontal");
const pixelsVerticalInput = document.getElementById("pixels_vertical");
const inchesDiagonalInput = document.getElementById("inches_diagonal");
const speedChartCanvas = document.getElementById("speedChart");
const maxSpeedDisplay = document.getElementById("maxSpeedDisplay");

function updateCustomFields() {
    const selectedOption = monitorSelect.value;

    switch (selectedOption) {
        case "24inch1080p":
            pixelsHorizontalInput.value = 1920;
            pixelsVerticalInput.value = 1080;
            inchesDiagonalInput.value = 24;
            break;
        case "27inch1080p":
            pixelsHorizontalInput.value = 1920;
            pixelsVerticalInput.value = 1080;
            inchesDiagonalInput.value = 27;
            break;
        case "27inch2k":
            pixelsHorizontalInput.value = 2560;
            pixelsVerticalInput.value = 1440;
            inchesDiagonalInput.value = 27;
            break;
        case "27inch4k":
            pixelsHorizontalInput.value = 3840;
            pixelsVerticalInput.value = 2160;
            inchesDiagonalInput.value = 27;
            break;
        default:
            pixelsHorizontalInput.value = '';
            pixelsVerticalInput.value = '';
            inchesDiagonalInput.value = '';
            break;
    }
}

function calculatePPI(pixels_horizontal, pixels_vertical, inches_diagonal) {
    return Math.sqrt(pixels_horizontal ** 2 + pixels_vertical ** 2) / inches_diagonal;
}

function startTracking() {
    const pixels_horizontal = pixelsHorizontalInput.value;
    const pixels_vertical = pixelsVerticalInput.value;
    const inches_diagonal = inchesDiagonalInput.value;

    if (!pixels_horizontal || !pixels_vertical || !inches_diagonal) {
        alert("Please enter all values.");
        return;
    }

    PPI = calculatePPI(pixels_horizontal, pixels_vertical, inches_diagonal);
    document.getElementById("input-form").style.display = "none";
    document.getElementById("stats").style.display = "block";

    speedData = [];
    tracking = true;
    lastTime = performance.now();

    setTimeout(stopTracking, trackingDuration);
    document.addEventListener("mousemove", trackMouseMovement);
}

function stopTracking() {
    tracking = false;
    document.removeEventListener("mousemove", trackMouseMovement);
    plotSpeedChart();
}

function trackMouseMovement(event) {
    if (!tracking) return;

    const currentTime = performance.now();
    const deltaTime = (currentTime - lastTime) / 1000; // Convert to seconds

    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Convert pixels to meters
    const distanceMeters = (distance / PPI) * inchesToMeters;
    const speedMeters = distanceMeters / deltaTime;

    speedData.push({ time: currentTime - lastTime, speed: speedMeters });

    lastTime = currentTime;
    lastX = event.clientX;
    lastY = event.clientY;
}

function plotSpeedChart() {
    const ctx = speedChartCanvas.getContext("2d");
    const labels = speedData.map((data, index) => (index * updateInterval / 1000).toFixed(2));
    const speeds = speedData.map(data => data.speed.toFixed(2));

    // Detect spin-out points
    const spinOutPoints = speedData.map((data, index) => {
        if (index > 0 && data.speed < speedData[index - 1].speed / 2 && data.speed < 1) {
            return data.speed;
        }
        return null;
    });

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Speed (m/s)',
                    data: speeds,
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1,
                    fill: false
                },
                {
                    label: 'Spin-Out Points',
                    data: spinOutPoints,
                    borderColor: 'rgba(255, 0, 0, 1)',
                    borderWidth: 1,
                    fill: false,
                    pointBackgroundColor: 'rgba(255, 0, 0, 1)',
                    showLine: false,
                    pointRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Time (s)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Speed (m/s)'
                    }
                }
            },
            plugins: {
                annotation: {
                    annotations: spinOutPoints.map((point, index) => {
                        if (point !== null) {
                            return {
                                type: 'point',
                                xValue: labels[index],
                                yValue: point,
                                backgroundColor: 'red',
                                borderColor: 'red',
                                radius: 5
                            };
                        }
                        return null;
                    }).filter(annotation => annotation !== null)
                }
            }
        }
    });

    const maxSpeed = Math.max(...speeds);
    maxSpeedDisplay.textContent = maxSpeed.toFixed(2);
}