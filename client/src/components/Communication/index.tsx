import React,{useEffect, useRef} from 'react'
import useMediaStream from '../../hooks/media'

function ParticipantLog() {
      const videoRef = useRef<HTMLVideoElement>(null);

    const {
        stream,
        loading,
        error,
        getMedia,
        stopMedia
    } = useMediaStream();
    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);
  return (
        <div>
            <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                width="500"
            />

            <div>
                <button onClick={getMedia} disabled={loading}>
                    {loading ? "Getting access..." : "Start Camera"}
                </button>

                <button onClick={stopMedia}>
                    Stop Camera
                </button>
            </div>

            {error && <p>{error}</p>}
        </div>
    );
}

export default ParticipantLog