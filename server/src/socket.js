/*
 * FILE:    src/socket.js
 * LAYER:   Infrastructure / WebSockets
 * PURPOSE: Initializes and manages the Socket.io server instance.
 *          Provides getIO() to emit events from anywhere in controllers/jobs.
 *
 * DEPENDS ON:
 *   - socket.io
 *
 * USED BY:
 *   - server.js (initialization)
 *   - src/controllers/bookingController.js (emits slotUpdated)
 *   - src/utils/expireBookingsJob.js (emits slotUpdated)
 */

const { Server } = require("socket.io");

let io = null;

/**
 * Initializes Socket.io with an HTTP server instance.
 * // Sets up CORS to allow connections from any origin.
 * // Listens for client connections and disconnections.
 *
 * @param {import("http").Server} httpServer
 * @returns {import("socket.io").Server}
 */


//what use of this function is? The `initSocket` function is useful for setting up real-time communication between the server and clients using WebSockets. By initializing a Socket.io server, it allows the application to handle events such as client connections, disconnections, and custom events (like updates to booking slots) in real-time. This is particularly beneficial for applications that require instant updates, such as chat applications, live notifications, or collaborative tools. It provides a centralized way to manage WebSocket connections and ensures that the server can communicate with multiple clients efficiently.

//dont we havealterative to this function? Yes, there are alternatives to using the `initSocket` function for setting up real-time communication in a Node.js application. Some alternatives include:
// 1. **Using WebSocket Libraries Directly**: Instead of using Socket.io, you can use the native WebSocket API or libraries like `ws` to create a WebSocket server. This approach gives you more control over the WebSocket protocol but requires more boilerplate code for handling connections and events.

// 2. **Server-Sent Events (SSE)**: If your application only needs one-way communication from the server to the client (e.g., live updates), you can use Server-Sent Events. SSE is simpler than WebSockets and works well for scenarios where clients only need to receive updates.

// 3. **GraphQL Subscriptions**: If your application uses GraphQL, you can implement real-time updates using GraphQL subscriptions. This allows clients to subscribe to specific events and receive updates when data changes.

// 4. **Third-Party Services**: You can also use third-party services like Pusher, Firebase Realtime Database, or Ably that provide real-time communication capabilities without having to manage the WebSocket server yourself. These services handle scaling, connection management, and event broadcasting for you.

// 5. **MQTT Protocol**: For IoT applications or scenarios requiring lightweight messaging, you can use the MQTT protocol with libraries like `mqtt.js`. This is suitable for devices with limited resources.

// Each alternative has its own advantages and trade-offs, so the choice depends on the specific requirements of your application, such as the need for bidirectional communication, scalability, ease of use, and compatibility with existing technologies.

//i nreally need to know what exactly this socket means and what is the use of it? In the context of web development, a "socket" refers to an endpoint for sending and receiving data across a network. Sockets are used to establish a communication channel between two devices (like a client and a server) over the internet or a local network.

// ### What is a Socket?
// - A socket is a combination of an IP address and a port number that uniquely identifies a connection point on a network.
// - In web applications, sockets are often used to enable real-time communication between clients (like web browsers) and servers.

// ### Use of Sockets
// 1. **Real-Time Communication**: Sockets allow for instant data exchange between the client and server without the need for repeated HTTP requests. This is essential for applications like chat apps, live notifications, multiplayer games, and collaborative tools.

// 2. **Bidirectional Communication**: Unlike traditional HTTP requests where the client initiates communication, sockets allow both the client and server to send messages to each other at any time. This enables more interactive and dynamic applications.

// 3. **Event-Driven Architecture**: Sockets support an event-driven model where specific events (like "message received" or "user connected") can trigger actions in the application. This makes it easier to manage complex interactions in real-time

//using socket we can do real time stuff but what ios init socket fun does it method in the socket library or else what exactly is it? The `initSocket` function is not a built-in method of the Socket.io library; rather, it is a custom function defined in your application to initialize and configure a Socket.io server instance. Here's what the `initSocket` function does in detail:

// 1. **Initialization**: It creates a new instance of the Socket.io server by calling `new Server(httpServer)`, where `httpServer` is an existing HTTP server (like one created with Express). This allows Socket.io to listen for WebSocket connections on the same server.
// 2. **CORS Configuration**: It sets up Cross-Origin Resource Sharing (CORS) settings to allow clients from different origins (domains) to connect to the Socket.io server. This is important for web applications that may be hosted on different domains or ports.
// 3. **Connection Handling**: It listens for client connections using `io.on("connection", ...)`. When a client connects, it logs the connection and sets up an event listener for when the client disconnects.
// 4. **Return Value**: Finally, it returns the initialized Socket.io server instance (`io`) so that it can be used elsewhere in the application to emit events or handle further socket interactions.

// In summary, `initSocket` is a custom function that encapsulates the setup and configuration of a Socket.io server, making it easier to manage WebSocket connections in your application.
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: "*", // allow connection from any client origin in dev/prod
      methods: ["GET", "POST", "PUT", "DELETE"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    socket.on("disconnect", () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

/**
 * Returns the active Socket.io server instance.
 * @returns {import("socket.io").Server}
 */

// The `getIO` function is useful for accessing the initialized Socket.io server instance from other parts of the application, such as controllers or background jobs. This allows you to emit events to connected clients without needing to pass the `io` instance around explicitly. If `getIO` is called before `initSocket`, it returns a mock object that logs a warning, preventing runtime errors.
// above init stuff for creation of socket server and getIO is for getting the instance of socket server to emit events from anywhere in the application.
const getIO = () => {
  if (!io) {
    // Return a mock safe fallback if accessed before initialization
    return {
      emit: (...args) => console.warn("[Socket.io] getIO() called before init:", ...args),
    };
  }
  return io;
};

module.exports = {
  initSocket,
  getIO,
};
