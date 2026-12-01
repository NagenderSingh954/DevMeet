import { createContext, useCallback, useState, type ReactNode } from "react";
import Peer from 'simple-peer'
import type { Instance } from "simple-peer";
import useMediaStream from "../hooks/media";
import type { Socket } from "socket.io-client";
import { StreamServiceMsg } from "../constent/socketEvent";

interface PeerContextType {
    stream: MediaStream | null;
    getMedia: () => Promise<MediaStream | null>;
    stopMedia: () => void;
    peer: Instance | null;
    createPeer: (userId: string) => void;
}

const PeerContext = createContext<PeerContextType | null>(null);

interface PeerProviderProps {
    children: ReactNode;
    socket: Socket
}

const PeerProvider = ({ children, socket }: PeerProviderProps) => {
    const { stream, loading, error, getMedia, stopMedia } = useMediaStream();


    const [peer, setPeer] = useState<Instance | null>(null);

    const createPeer = useCallback((userId: string) => {

        if (!stream) {
            console.error("Media stream is not available");
            return;
        }

        const newPeer = new Peer({
            initiator: true,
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
            console.log("Peer connection established!");
        });

        setPeer(newPeer);

    }, [stream, socket]);





    return (
        <PeerContext.Provider value={{ stopMedia, stream, getMedia, peer, createPeer }}>
            {children}
        </PeerContext.Provider>
    )
}

export default PeerProvider;