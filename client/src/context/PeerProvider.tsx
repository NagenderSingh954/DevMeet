
import {
    createContext,
    useCallback,
    useRef,
    useState,
    type ReactNode
} from "react";

import Peer from "simple-peer";
import type { Instance, SignalData } from "simple-peer";
import useMediaStream from "../hooks/useMedia.tsx";
import type { Socket } from "socket.io-client";
import { StreamServiceMsg } from "../constent/socketEvent.ts";

interface PeerContextType {
    stream: MediaStream | null;
    getMedia: () => Promise<MediaStream | null>;
    stopMedia: () => void;

    peers: Map<string, Instance>;

    createPeer: (userId: string) => void;
    handleIncomingSignal: (incomingSignal: SignalData, userId: string) => void;
}

export const PeerContext = createContext<PeerContextType | null>(null);

interface PeerProviderProps {
    children: ReactNode;
    socket: Socket;
}

const PeerProvider = ({ children, socket }: PeerProviderProps) => {
    const {
        stream,
        getMedia,
        stopMedia
    } = useMediaStream();

    const peersRef = useRef<Map<string, Instance>>(new Map());
    const [peers, setPeers] = useState<Map<string, Instance>>(new Map());

    const addPeerToState = useCallback((userId: string, peer: Instance) => {
        peersRef.current.set(userId, peer);

        setPeers(new Map(peersRef.current));
    }, []);

    const createPeer = useCallback((userId: string) => {
        if (!stream) {
            console.log("Media stream is not available");
            return;
        }

        if (peersRef.current.has(userId)) {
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
            setPeers(new Map(peersRef.current));
        });

        addPeerToState(userId, newPeer);

    }, [stream, socket, addPeerToState]);

 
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
            setPeers(new Map(peersRef.current));
        });

        addPeerToState(userId, newPeer);

        newPeer.signal(incomingSignal);

    }, [stream, socket, addPeerToState]);

    return (
        <PeerContext.Provider
            value={{
                stream,
                getMedia,
                stopMedia,
                peers,
                createPeer,
                handleIncomingSignal
            }}
        >
            {children}
        </PeerContext.Provider>
    );
};

export default PeerProvider;
