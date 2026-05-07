// Get the local network IP address for the join URL
export async function getLocalIP() {
  // If already using IP in URL, use that
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    console.log("Using hostname from URL:", window.location.hostname);
    return window.location.hostname;
  }

  // Try to get local IP via WebRTC (works in most browsers)
  return new Promise((resolve) => {
    const ips = new Set();
    let resolved = false;

    try {
      const pc = new RTCPeerConnection({ iceServers: [] });

      pc.createDataChannel('');
      pc.createOffer()
        .then(offer => pc.setLocalDescription(offer))
        .catch(err => console.log("WebRTC offer error:", err));

      pc.onicecandidate = (ice) => {
        if (!ice || !ice.candidate) return;
        
        const ipRegex = /(\d+\.\d+\.\d+\.\d+)/;
        const ipAddress = ipRegex.exec(ice.candidate.candidate)?.[1];
        
        if (ipAddress && !ips.has(ipAddress) && !ipAddress.startsWith('127') && !ipAddress.startsWith('255')) {
          ips.add(ipAddress);
          if (!resolved) {
            resolved = true;
            pc.close();
            console.log("Detected local IP via WebRTC:", ipAddress);
            resolve(ipAddress);
          }
        }
      };

      // Fallback after 3 seconds
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          pc.close();
          const fallbackIP = Array.from(ips).find(ip => !ip.startsWith('127') && !ip.startsWith('255')) || 'localhost';
          console.log("WebRTC timeout, using fallback:", fallbackIP);
          resolve(fallbackIP);
        }
      }, 3000);
    } catch (err) {
      console.error("WebRTC error:", err);
      resolve('localhost');
    }
  });
}

