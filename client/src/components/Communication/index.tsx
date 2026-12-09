import { useEffect, useRef, useState } from "react";
import { usePeer } from "../../hooks/usePeer";
import useMediaStream from "../../hooks/useMedia";
import { getInitialsName } from "../../utils/name";

import MediaOptions from "./MediaOptions.tsx";
import type { RemoteUser } from "../../context/PeerProvider.tsx";
// import { getCurrentUser } from "../../utils/name";



function ParticipantLog() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [name, setName] = useState('')



    const {
        stream,
        getMedia,
        stopMedia,
        remoteStreams

    } = usePeer();
    const { error, getCamerasDetail } = useMediaStream()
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
        getCamerasDetail()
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
        return () => {
            if (permissionStatus) {
                permissionStatus.onchange = null;
            }
        };
    }, []);
    useEffect(() => {
        console.log("This is the remort Stream we are using ", remoteStreams);
    }, [remoteStreams]);
    useEffect(() => {
        let rawName = sessionStorage.getItem("devmeet_name") || "US"
        setName(getInitialsName(rawName, true))
    }, [])


    return (
        <div className="flex h-full w-full flex-col pb-6">
            <div className="min-h-0 flex-1 w-full overflow-y-auto">
                <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] auto-rows-max content-start gap-3 py-2">
                    <div
                        className="relative aspect-video bg-black rounded-lg overflow-hidden flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl">
                            {getInitialsName(name)}
                        </div>

                        <span className="absolute bottom-2 left-3 text-white text-sm">
                            {name}
                        </span>
                    </div>


                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className="relative aspect-video bg-black rounded-lg overflow-hidden flex items-center justify-center"
                        >
                            <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl">
                                {getInitialsName(name)}
                            </div>

                            <span className="absolute bottom-2 left-3 text-white text-sm">
                                {name}
                            </span>
                        </div>
                    ))}

                </div>
            </div>


            <MediaOptions />
        </div>
    );
}

export default ParticipantLog;