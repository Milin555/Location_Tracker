
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { Server as SocketIO } from "socket.io";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIO(server);

// Set up Express
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

// Socket.IO connection handling
io.on("connection", (socket) => {
    // Send the user their ID
    socket.emit("your-id", socket.id);
    
    // Handle location updates
    socket.on("send-location", (data) => {
        // Broadcast location to all clients
        io.emit("receive-location", {
            id: socket.id,
            ...data
        });
    });
    
    // Handle disconnection
    socket.on("disconnect", () => {
        io.emit("user-disconnected", socket.id);
    });
});

// Routes
app.get("/", (req, res) => {
    res.render("index");
});

// Start server
const PORT = 3001; // Using port 3001 to avoid conflicts
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
