import { useEffect, useRef, useState } from "react";
import { usePeer } from "../../hooks/usePeer";
import useMediaStream from "../../hooks/useMedia";
import { getCurrentUser } from "../../utils/name";


interface ParticipantLogProps {
    remoteStreams: Map<string, MediaStream>;
}

function ParticipantLog() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [name,setName]=useState('')
   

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
    let tm=getCurrentUser();
    setName(tm)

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
<div className="h-full w-full overflow-y-auto">
    <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] auto-rows-max content-start gap-3 py-2">

    {Array.from({ length: 5 }).map((_, index) => (
        <div
            key={index}
            className="relative aspect-video bg-[#252526] rounded-lg overflow-hidden flex items-center justify-center"
        >
            <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl">
                {name}
            </div>

            <span className="absolute bottom-2 left-3 text-white text-sm">
                Participant {index + 1}
            </span>
        </div>
    ))}

    </div>
</div>
    );
}

export default ParticipantLog;