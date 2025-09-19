import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// ======= KHỞI TẠO MEDIAPIPE TASKS =======
const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
);
// Giữ đúng theo ý ngài: createFromModelPath
const faceLandmarker = await FaceLandmarker.createFromModelPath(
    vision,
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
);
const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const button = document.getElementById("upload-button");

function renderToCanvas(image: HTMLImageElement, landmarks: any) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        console.error("Không lấy được 2D context từ canvas");
        return;
    }

    // Kích thước ảnh gốc
    const w = image.naturalWidth || image.width;
    const h = image.naturalHeight || image.height;

    // Scale theo DPR để ảnh/điểm nét trên màn hình retina
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    // Vẽ theo đơn vị CSS pixel
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Vẽ ảnh
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);

    const faces = landmarks?.faceLandmarks as
        | Array<Array<{ x: number; y: number; z?: number }>>
        | undefined;

    if (!faces || !faces.length) {
        console.warn("Không tìm thấy khuôn mặt nào.");
        return;
    }

    ctx.save();
    ctx.fillStyle = "rgba(0, 255, 0, 0.95)";
    ctx.strokeStyle = "rgba(0, 255, 255, 0.9)";
    ctx.lineWidth = 2;

    for (const face of faces) {
        for (const p of face) {
            const x = p.x * w;
            const y = p.y * h;
            ctx.beginPath();
            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }

        const xs = face.map((p) => p.x * w);
        const ys = face.map((p) => p.y * h);
        const minX = Math.min(...xs),
            maxX = Math.max(...xs);
        const minY = Math.min(...ys),
            maxY = Math.max(...ys);
        ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
    }

    ctx.restore();
}

button?.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.oninput = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = async (event) => {
            const image = new Image();
            image.src = event.target?.result as string;

            image.onload = () => {
                console.time("Load FaceLandmarker model");
                const landmarks = faceLandmarker.detect(image);
                renderToCanvas(image, landmarks);
                console.timeEnd("Load FaceLandmarker model");
            };

            image.onerror = () => {
                console.error("Failed to load image");
            };
        };

        reader.readAsDataURL(file);
    };

    input.click();
});
