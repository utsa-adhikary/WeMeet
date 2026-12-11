const { Server } = require("socket.io");

function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN,
      methods: ["GET", "POST"],
    },
  });

  const meetings = new Map();
  const socketToMeeting = new Map();

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-room", ({ meetingCode, user }) => {
      if (!meetings.has(meetingCode)) {
        meetings.set(meetingCode, new Map());
      }

      const participants = meetings.get(meetingCode);

      const existingParticipants = Array.from(participants.values());

      const participant = {
        userId: user._id,
        username: user.username,
        socketId: socket.id,
      };

      participants.set(user._id, participant);

      socketToMeeting.set(socket.id, {
        meetingCode,
        userId: user._id,
      });

      socket.join(meetingCode);

      socket.emit("existing-participants", existingParticipants);

      socket.to(meetingCode).emit("user-joined", participant);
    });

    // Handle disconnection
    socket.on("disconnect", () => {
      const session = socketToMeeting.get(socket.id);

      if (!session) return;

      const { meetingCode, userId } = session;

      const participants = meetings.get(meetingCode);

      if (participants) {
        const participant = participants.get(userId);

        participants.delete(userId);

        // Notify remaining participants
        io.to(meetingCode).emit("user-left", {
          userId,
          username: participant?.username,
        });

        // Delete empty meeting
        if (participants.size === 0) {
          meetings.delete(meetingCode);
        }
      }

      socketToMeeting.delete(socket.id);

      console.log("User disconnected:", socket.id);
    });
  });

  return io;
}

module.exports = { initializeSocket };
