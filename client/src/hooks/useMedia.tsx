
import { useState, useRef, useCallback, useEffect } from "react";

export default function useMediaStream() {
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const streamRef = useRef<MediaStream | null>(null);
    const testingStream = () => {
        const canvas = document.createElement("canvas");
    
        canvas.width = 640;
        canvas.height = 480;
    
        const ctx = canvas.getContext("2d")!;
    
        let x = 0;
    
        const draw = () => {
            ctx.fillStyle = "blue";
            ctx.fillRect(0, 0, 640, 480);
    
            ctx.fillStyle = "white";
            ctx.font = "30px Arial";
            ctx.fillText("DevMeet Test Stream", 100, 240);
    
            ctx.fillStyle = "yellow";
            ctx.fillRect(x, 300, 50, 50);
    
            x = (x + 3) % 640;
        };
    
        draw();
    
        const interval = setInterval(draw, 1000 / 30);
    
        const stream = canvas.captureStream(30);
    
        stream.getVideoTracks()[0].addEventListener("ended", () => {
            clearInterval(interval);
        });
    
        return stream;
    };

    // const getMedia = useCallback(async () => {
    //     try {
    //         setLoading(true)

    //         let mediaStream = await navigator.mediaDevices.getUserMedia({
    //             video: true,
    //             audio: true
    //         });

    //         streamRef.current = mediaStream;
    //         setStream(mediaStream)
    //         return mediaStream

    //     } catch (err) {

    //         setError(
    //             err instanceof Error
    //                 ? err.message
    //                 : "Unable to access camera or microphone"
    //         );

    //         return null;
    //     } finally {
    //         setLoading(false)
    //     }
    // })
    const getMedia = async () => {
    const media = testingStream();

    setStream(media);

    return media;
};
    const stopMedia = useCallback(() => {
        streamRef.current?.getTracks().forEach(track => track.stop());

        streamRef.current = null;
        setStream(null);
    })
    useEffect(() => {
        return () => streamRef.current?.getTracks().forEach(track => track.stop());
    }, [])

    return {
        stream,
        loading,
        error,
        getMedia,
        stopMedia,
    };
}
