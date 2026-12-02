
import { useState, useRef, useCallback, useEffect } from "react";

export default function useMediaStream() {
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const streamRef = useRef<MediaStream | null>(null);

    const getMedia = useCallback(async () => {
        try {
            setLoading(true)

            let mediaStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });

            streamRef.current = mediaStream;
            setStream(mediaStream)
            return mediaStream

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to access camera or microphone"
            );

            return null;
        } finally {
            setLoading(false)
        }
    })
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
