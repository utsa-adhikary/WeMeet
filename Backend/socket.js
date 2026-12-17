const { Server } = require("socket.io");

const MAX_PARTICIPANTS = 2;

function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN,
      methods: ["GET", "POST"],
    },
  });

  const meetings = new Map(); // meetingCode -> Map(userId -> participant)
  const socketToMeeting = new Map(); // socket.id -> { meetingCode, userId }

  io.on("connection", (socket) => {
    // console.log("User connected:", socket.id);

    socket.on("join-room", ({ meetingCode, user } = {}, ack) => {
      const respond = (payload) => {
        if (typeof ack === "function") ack(payload);
      };

      if (!meetingCode || !user?.userId) {
        return respond({ ok: false, reason: "invalid-payload" });
      }
      if (socketToMeeting.has(socket.id)) {
        return respond({ ok: true, alreadyInRoom: true });
      }

      const participants = meetings.get(meetingCode) || new Map();
      const previous = participants.get(user.userId);

      if (!previous && participants.size >= MAX_PARTICIPANTS) {
        socket.emit("room-full");
        return respond({ ok: false, reason: "room-full" });
      }

      const participant = { ...user, socketId: socket.id };
      participants.set(user.userId, participant);
      meetings.set(meetingCode, participants);
      socketToMeeting.set(socket.id, { meetingCode, userId: user.userId });

      if (previous) {
        io.sockets.sockets.get(previous.socketId)?.disconnect(true);
      }

      socket.join(meetingCode);

      socket.emit(
        "existing-participants",
        Array.from(participants.values()).filter(
          (p) => p.userId !== user.userId,
        ),
      );
      socket.to(meetingCode).emit("user-joined", participant);
      // console.log(socket.id, "joined meeting:", meetingCode);
      respond({ ok: true });
    });

    function removeParticipantFromRoom(socketInstance) {
      const session = socketToMeeting.get(socketInstance.id);
      if (!session) return;

      const { meetingCode, userId } = session;
      const participants = meetings.get(meetingCode);

      if (participants?.get(userId)?.socketId === socketInstance.id) {
        participants.delete(userId);
        socketInstance.leave(meetingCode);
        io.to(meetingCode).emit("user-left", {
          userId,
          socketId: socketInstance.id,
        });

        if (participants.size === 0) meetings.delete(meetingCode);
      }

      socketToMeeting.delete(socketInstance.id);
      // console.log(socket.id, "left meeting:", meetingCode);
    }

    socket.on("leave-room", ({ meetingCode, user }) => {
      removeParticipantFromRoom(socket);
    });

    socket.on("disconnect", () => {
      removeParticipantFromRoom(socket);
      // console.log("User disconnected:", socket.id);
    });

    socket.on("webrtc-offer", ({ toSocketId, offer } = {}) => {
      if (!toSocketId || !offer) return;
      io.to(toSocketId).emit("webrtc-offer", {
        fromSocketId: socket.id,
        offer,
      });
    });

    socket.on("webrtc-answer", ({ toSocketId, answer } = {}) => {
      if (!toSocketId || !answer) return;
      io.to(toSocketId).emit("webrtc-answer", {
        fromSocketId: socket.id,
        answer,
      });
    });

    socket.on("webrtc-ice-candidate", ({ toSocketId, candidate } = {}) => {
      if (!toSocketId || !candidate) return;
      io.to(toSocketId).emit("webrtc-ice-candidate", {
        fromSocketId: socket.id,
        candidate,
      });
    });
  });

  return io;
}

module.exports = { initializeSocket };
