import { useEffect, useRef } from "react";
import { usePeer } from "../../hooks/usePeer";
import useMediaStream from "../../hooks/useMedia";


interface ParticipantLogProps {
    remoteStreams: Map<string, MediaStream>;
}

function ParticipantLog() {
    const videoRef = useRef<HTMLVideoElement>(null);

    const {
        stream,
        getMedia,
        stopMedia,
       remoteStreams
    } = usePeer();
    const {error}=useMediaStream()
  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    video.srcObject = stream ?? null;

    if (stream) {
        video.play().catch(err => {
            console.error("Local video playback error:", err);
        });
    }

    return () => {
        video.srcObject = null;
    };
}, [stream]);
useEffect(() => {
    let permissionStatus: PermissionStatus;

    const listenPermission = async () => {
        try {
            permissionStatus = await navigator.permissions.query({
                name: "camera" as PermissionName
            });

            permissionStatus.onchange = async () => {
                console.log("Camera permission:", permissionStatus.state);

                if (permissionStatus.state === "granted") {
                    await getMedia();
                }

                // if (permissionStatus.state === "denied") {
                //     stopCamera();
                // }
            };

        } catch (error) {
            console.error("Permission API error:", error);
        }
    };

    listenPermission();
    console.log("This is the remort Stream we are using ",remoteStreams)
    return () => {
        if (permissionStatus) {
            permissionStatus.onchange = null;
        }
    };
}, []);


    return (
        <div>
            {/* Local participant */}
            <div>
                <h3>You</h3>

                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                />
            </div>

            {/* Remote participants */}
            {Array.from(remoteStreams.entries()).map(
                ([userId, remoteStream]) => (
                    <div key={userId}>
                        <h3>{userId}</h3>

                        <video
                            autoPlay
                            playsInline
                            ref={(video) => {
                                if (video) {
                                    video.srcObject = remoteStream;
                                }
                            }}
                        />
                    </div>
                )
            )}

            {/* <button onClick={getMedia} disabled={loading}>
                {loading ? "Getting access..." : "Start Camera"}
            </button> */}

            <button onClick={stopMedia}>
                Stop Camera
            </button>

            {error && <p>{error}</p>}
        </div>
    );
}

export default ParticipantLog;