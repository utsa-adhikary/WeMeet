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
    console.log("User connected:", socket.id);

    socket.on("join-room", ({ meetingCode, user } = {}) => {
      if (!meetingCode || !user?.userId) return;
      if (socketToMeeting.has(socket.id)) return;

      const participants = meetings.get(meetingCode) || new Map();
      const previous = participants.get(user.userId);

      if (!previous && participants.size >= MAX_PARTICIPANTS) {
        socket.emit("room-full");
        return;
      }

      const participant = { ...user, socketId: socket.id };
      participants.set(user.userId, participant);
      meetings.set(meetingCode, participants);
      socketToMeeting.set(socket.id, { meetingCode, userId: user.userId });

      // Same user joining again (e.g. a second tab): drop the old connection.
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
    });

    socket.on("disconnect", () => {
      const session = socketToMeeting.get(socket.id);
      if (!session) return;

      const { meetingCode, userId } = session;
      const participants = meetings.get(meetingCode);

      // Only remove if this socket is still the user's active socket.
      if (participants?.get(userId)?.socketId === socket.id) {
        participants.delete(userId);
        io.to(meetingCode).emit("user-left", { userId, socketId: socket.id });

        if (participants.size === 0) meetings.delete(meetingCode);
      }

      socketToMeeting.delete(socket.id);
      console.log("User disconnected:", socket.id);
    });
  });

  return io;
}

module.exports = { initializeSocket };