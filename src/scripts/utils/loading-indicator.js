const loadingElement = document.getElementById('loading-indicator');

export function showLoading() {
    if (loadingElement) {
        loadingElement.style.display = 'flex';
        loadingElement.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; 
    }
}

export function hideLoading() {
    if (loadingElement) {
        
        setTimeout(() => {
            loadingElement.style.display = 'none';
            loadingElement.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }, 150); 
    }
}