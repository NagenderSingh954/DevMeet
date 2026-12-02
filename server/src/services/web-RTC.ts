import type {Server,Socket } from 'socket.io'
import { StreamServiceMsg } from '../constant/messages';


// interface handleSignalParameter{
//     io:Server,socket:Socket,rooms:Map<string, any>,{targetUserID,signal}:any
// }

const handleSignal=(io:Server,socket:Socket,rooms:Map<string, any>,{targetUserID,signal}:any)=>{
    const {roomId,participantId}=socket.data;

    const room=rooms.get(roomId)

    if(!room) return;
    const target=room.participant.get(targetUserID);

    io.to(target.socketId).emit(StreamServiceMsg.SIGNAL,{
        senderUserID: participantId,
        signal
    })
}

export {handleSignal}