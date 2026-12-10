
import {
    createContext,
    useCallback,
    useRef,
    useState,
    type ReactNode,
    type RefObject
} from "react";

import Peer from "simple-peer";
import type { Instance, SignalData } from "simple-peer";
import useMediaStream, { type MediaErrorInfo } from "../hooks/useMedia.tsx";
import type { Socket } from "socket.io-client";
import { StreamServiceMsg } from "../constent/socketEvent.ts";

interface PeerContextType {
    stream: MediaStream | null;
    mediaError: MediaErrorInfo | null;
    getMedia: () => Promise<MediaStream | null>;
    stopMedia: () => void;
    startCamera: (deviceId?: string) => Promise<MediaStream | null>;
    stopCamera: () => void;
    startMic: (deviceId?: string) => Promise<MediaStream | null>;
    stopMic: () => void;
    speakerEnabled: boolean;
    setSpeakerEnabled: (enabled: boolean) => void;
    selectedSpeakerId: string | null;
    setSelectedSpeakerId: (deviceId: string | null) => void;
    reportMediaError: (type: MediaErrorInfo["type"], err: unknown) => void;
    remoteStreams: Map<string, RemoteUser>;
    peersRef: RefObject<Map<string, Instance>>;

    createPeer: (userId: string, initiator: boolean, name?: string) => Instance;
    handleIncomingSignal: (incomingSignal: SignalData, userId: string, name?: string) => void;
}
export interface RemoteUser {
    remoteStream: MediaStream;
    name: string;
}

export const PeerContext = createContext<PeerContextType | null>(null);

interface PeerProviderProps {
    children: ReactNode;
    socket: Socket;
}


const PeerProvider = ({ children, socket }: PeerProviderProps) => {
    const {
        stream,
        error: mediaError,
        getMedia,
        stopMedia,
        startCamera,
        stopCamera,
        startMic,
        stopMic,
        reportMediaError,
    } = useMediaStream();
    const [speakerEnabled, setSpeakerEnabled] = useState(true);
    const [selectedSpeakerId, setSelectedSpeakerId] = useState<string | null>(null);
    const [remoteStreams, setRemoteStreams] = useState<Map<string, RemoteUser>>(
        new Map()
    );

    const peersRef = useRef<Map<string, Instance>>(new Map());
    const handleRemoteStream = useCallback(
        (userId: string, remoteStream: MediaStream, name?: string) => {
            setRemoteStreams(prev => {
                const updated = new Map(prev);
                updated.set(userId, { remoteStream, name: name || userId });
                return updated;
            });
        },
        []
    );


    const createPeer = useCallback((userId: string, initiator: boolean, name?: string) => {
        const existingPeer = peersRef.current.get(userId);

        if (existingPeer) return existingPeer;

        const peer = new Peer({
            initiator,
            trickle: true,
            stream: stream ?? undefined
        });

        peersRef.current.set(userId, peer);
        peer.on("signal", (signal) => {
            socket.emit(StreamServiceMsg.SIGNAL, {
                userId,
                signal
            })  //sending this to ther server 
        })
        peer.on("connect", () => {
            console.log("CONNECTED:", userId);

            peer.send("Hello from DevMeet!");
        });
        peer.on("stream", (remortStream: MediaStream) => {
            console.log("Received the video Stream", remortStream)
            handleRemoteStream(userId, remortStream, name);
        })


        peer.on("data", (data) => {
            console.log("Received:", data.toString());
        });
        peer.on("error", (err) => {
            console.error("Peer error:", userId, err);
        });

        peer.on("close", () => {
            console.log("Peer closed:", userId);
            peersRef.current.delete(userId);
            setRemoteStreams(prev => {
                if (!prev.has(userId)) return prev;
                const updated = new Map(prev);
                updated.delete(userId);
                return updated;
            });
        });

        return peer;

    }, [socket, stream, handleRemoteStream]);




    const handleIncomingSignal = useCallback((
        incomingSignal: SignalData,
        userId: string
    ) => {
        if (!stream) {
            console.error("Media stream is not available");
            return;
        }

        const existingPeer = peersRef.current.get(userId);


        if (existingPeer) {
            existingPeer.signal(incomingSignal);
            return;
        }


        const newPeer = new Peer({
            initiator: false,
            stream,
            trickle: true
        });

        newPeer.on("signal", (signal) => {
            socket.emit(StreamServiceMsg.SIGNAL, {
                targetUserID: userId,
                signal
            });
        });

        newPeer.on("connect", () => {
            console.log(`Connected with ${userId}`);
        });

        newPeer.on("stream", (remoteStream) => {
            console.log(`Received stream from ${userId}`, remoteStream);
        });

        newPeer.on("error", (err) => {
            console.error(`Peer error with ${userId}:`, err);
        });

        newPeer.on("close", () => {
            peersRef.current.delete(userId);
        });

        peersRef.current.set(userId, newPeer);

        newPeer.signal(incomingSignal);

    }, [stream, socket]);

    return (
        <PeerContext.Provider
            value={{
                stream,
                mediaError,
                getMedia,
                stopMedia,
                startCamera,
                stopCamera,
                startMic,
                stopMic,
                speakerEnabled,
                setSpeakerEnabled,
                selectedSpeakerId,
                setSelectedSpeakerId,
                reportMediaError,
                peersRef,
                createPeer,
                handleIncomingSignal,
                remoteStreams,
                
            }}
        >
            {children}
        </PeerContext.Provider>
    );
};

export default PeerProvider;
