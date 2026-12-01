
import { useState, useRef, useCallback, useEffect } from "react";

export default function useMediaStream() {
    const [stream,setStream]=useState<MediaStream | null>(null)
    const [error,setError]=useState(null);
    const [loading,setLoading]=useState(false);
    const streamRef=useRef(null)

    const getMedia= useCallback(async()=>{
        try {
            setLoading(true)

            let mediaStrem=await navigator.mediaDevices.getUserMedia({
                video:true,
                audio:true
            });

            streamRef.current=mediaStrem;
            setStream(mediaStream)
            return mediaStrem
            
        } catch (err) {
            setError(
            err instanceof Error
                ? err.message
                : "Unable to access camera or microphone"
        );

        return null;
        } finally{
            setLoading(false)
        }  
    })
    const stopMedia=useCallback(()=>{
        streamRef.current?.getTracks().forEach(track => track.stop());

    streamRef.current = null;
    setStream(null);
    })
    useEffect(()=>{
        return ()=> streamRef.current?.getTracks().forEach(track => track.stop());
    },[])

    return {
    stream,
    loading,
    error,
    getMedia,
    stopMedia,
};
}
