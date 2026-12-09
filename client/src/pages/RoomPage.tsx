"use client"
import React, { useContext, useEffect, useRef, useState } from 'react'
import {
  Group,
  Panel,
  Separator,
} from "react-resizable-panels";
import { Navbar } from '../components/roompage/Navbar.tsx';
import Notepad from '../components/notepad/Notepad.tsx';
import MonacoEditor from '../components/editor';
import Preview from '../components/preview/index.tsx';
import HtmlProvider from '../context/Providet.tsx';
import Terminal from '../components/Terminal.tsx';
import { useParams } from 'react-router-dom';
import socket from '../utils/socket.ts';
import { ROOM_EVENTS, StreamServiceMsg, USER_EVENTS } from '../constent/socketEvent.ts';
import ParticipantLog from '../components/Communication/index.tsx';
import { usePeer } from '../hooks/usePeer.tsx';
import Stream from 'stream';



function RoomPage() {
  const { roomId } = useParams()
  const {
    stopMedia,
    stream,
    getMedia,
    createPeer,
    remoteStreams,
    peersRef,
    handleIncomingSignal
  } = usePeer();
  const hasJoinedRoom = useRef(false);
  const [mediaReady, setMediaReady] = useState(false);

  useEffect(() => {
    let active = true;
    getMedia().finally(() => {
      if (active) {
        setMediaReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUserJoined = ({ userId, name }: { userId: string; name?: string }) => {
      // console.log("New participant joined:", userId);
      createPeer(userId, true, name);
    };

    const handleSignal = ({
      senderUserID,
      signal,
      name,
    }: {
      senderUserID: string;
      signal: any;
      name?: string;
    }) => {
      console.log("Received signal from:", senderUserID, "name:", name);

      let peer = peersRef.current.get(senderUserID);

      if (!peer) {
        console.log("Creating receiver peer for:", senderUserID);
        peer = createPeer(senderUserID, false, name);
      }

      console.log("Passing signal to peer.signal()");
      peer.signal(signal);
    };


    socket.on(USER_EVENTS.USER_JOINED, handleUserJoined);
    socket.on(StreamServiceMsg.SIGNAL, handleSignal)


    return () => {
      socket.off(USER_EVENTS.USER_JOINED, handleUserJoined);
      socket.off(StreamServiceMsg.SIGNAL, handleSignal)

    };
  }, [stream, createPeer, peersRef]);
  useEffect(() => {
    if (!mediaReady || hasJoinedRoom.current) return;

    const participantId = sessionStorage.getItem("devmeet_participant");
    const name = sessionStorage.getItem("devmeet_name");
    const storedRoomId = sessionStorage.getItem("roomId");

    const currentRoomId = roomId || storedRoomId;

    if (!currentRoomId || !participantId || !name) return;

    const handleConnect = () => {
      if (hasJoinedRoom.current) return;
      hasJoinedRoom.current = true;

      console.log("Socket connected. Joining room...");


      socket.emit(ROOM_EVENTS.JOIN_ROOM, {
        roomId: currentRoomId,
        participantId,
        name
      });
    };

    if (socket.connected) {
      handleConnect();
    } else {
      socket.once("connect", handleConnect);
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
    };
  }, [mediaReady, roomId])





  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-gray-950 text-white">
      <Navbar></Navbar>
      <div className="min-h-0 flex-1 w-full">

        <Group orientation="horizontal">

          <Panel defaultSize="20%" minSize="12%">
            <div className="h-full rounded-lg bg-gray-900">
              <div className="h-full w-full">
                <Notepad />

              </div>
            </div>
          </Panel>

          <Separator className="w-[1px] cursor-col-resize hover:bg-blue-500" />

          <Panel defaultSize="80%" minSize="30%">
            <Group orientation="vertical">
              <HtmlProvider>
                <Panel defaultSize="75%" minSize="17%">
                  <Group orientation="horizontal">
                    <Panel defaultSize="50%" minSize="15%">
                      <div className="h-full rounded-lg bg-gray-900">
                        <MonacoEditor />
                      </div>
                    </Panel>
                    <Separator className="w-0.5 cursor-col-resize hover:bg-blue-500" />
                    <Panel defaultSize="50%" minSize="15%">
                      <div className="h-full rounded-lg bg-gray-900 ">
                        <Preview />
                      </div>
                    </Panel>

                  </Group>
                </Panel>

                <Separator className="h-0.5 cursor-col-resize hover:bg-blue-500" />

                <Panel defaultSize="25%" minSize="17%">
                  <div className="h-full rounded-lg bg-gray-800">
                    <Terminal />
                  </div>
                </Panel>
              </HtmlProvider>
            </Group>
          </Panel>
          <Separator className="w-0.5 cursor-col-resize hover:bg-blue-500" />
          <Panel defaultSize="20%" minSize="12%">
            <div className="h-full rounded-lg bg-gray-900 p-4">
              <ParticipantLog />
            </div>
          </Panel>

        </Group>
      </div>
    </div>
  )
}

export { RoomPage }