let mediaStream = null;

/**
 * @param {HTMLVideoElement} videoElement
 */
export async function startCamera(videoElement) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Browser tidak mendukung akses kamera.');
        return;
    }

    try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoElement.srcObject = mediaStream;
        videoElement.style.display = 'block';
        videoElement.play();
    } catch (error) {
        console.error('Gagal mengakses kamera:', error);
        alert('Izin kamera ditolak atau kamera tidak tersedia.');
    }
}

/**
 * @param {HTMLVideoElement} videoElement
 * @returns {Blob | null} 
 */

export function takePicture(videoElement) {
    if (!mediaStream) return null;

    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const context = canvas.getContext('2d');
    context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

    stopCamera();

    videoElement.style.display = 'none';

    return new Promise(resolve => {
        canvas.toBlob(blob => {
            resolve(blob);
        }, 'image/jpeg', 0.8); 
    });
}

export function stopCamera() {
    if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
        mediaStream = null;
    }
}