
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
    remoteStreams: Map<string, MediaStream>;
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
    const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(
        new Map()
    );

    const peersRef = useRef<Map<string, Instance>>(new Map());
    const [peers, setPeers] = useState<Map<string, Instance>>(new Map());

    const addPeerToState = useCallback((userId: string, peer: Instance) => {
        peersRef.current.set(userId, peer);

        setPeers(new Map(peersRef.current));
    }, []);
    const handleRemoteStream = useCallback(
        (userId: string, remoteStream: MediaStream) => {
            setRemoteStreams(prev => {
                const updated = new Map(prev);
                updated.set(userId, remoteStream);
                return updated;
            });
        },
        []
    );


    const createPeer = useCallback((userId: string, initiator: boolean) => {
        const existingPeer = peersRef.current.get(userId);

        if (existingPeer) return existingPeer;

        const peer = new Peer({
            initiator,
            trickle: true,
            stream
        });

       
        peersRef.current.set(userId, peer);
        peers.set(userId, peer)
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
        peer.on("stream",(remortStream:MediaStream)=>{
            console.log("Received the video Stream",remortStream)
            handleRemoteStream(userId, remortStream);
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
        });

        return peer;

    }, [socket]);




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
                handleIncomingSignal,
                remoteStreams,
            }}
        >
            {children}
        </PeerContext.Provider>
    );
};

export default PeerProvider;
