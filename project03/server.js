const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const DB_FILE = path.join(__dirname, "database.json");

// Pillar 1 & 2: Structural Schema & File-Based Storage Engine Initialization
function initializeDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const initialSchema = {
      tables: {
        users: [], // Columns: id (PK), name (NOT NULL), email (UNIQUE, NOT NULL)
        user_profiles: [], // Columns: id (PK), user_id (FK), bio
      },
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialSchema, null, 2));
  }
}

// Pillar 4: Secure Parameterized Query Processor (Neutralizes SQL Injection)
function dbExecute(queryString, params = []) {
  const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

  // Create operation: SQL INSERT
  if (queryString.startsWith("INSERT INTO users")) {
    const [name, email] = params; // Inputs isolated securely as harmless data

    // Data Integrity Matrix: Schema-level Constraints
    if (!name || !email)
      throw new Error("NOT NULL Constraint Violation: Fields cannot be empty.");
    if (
      db.tables.users.some((u) => u.email.toLowerCase() === email.toLowerCase())
    ) {
      throw new Error(
        "UNIQUE Constraint Violation: Email identifier already exists in the database.",
      );
    }

    const newId =
      db.tables.users.length > 0
        ? Math.max(...db.tables.users.map((u) => u.id)) + 1
        : 101;
    const newUser = { id: newId, name, email };
    db.tables.users.push(newUser);

    // Cascading Relational Geometry: Auto-create corresponding 1:1 foreign key entry
    db.tables.user_profiles.push({
      id: db.tables.user_profiles.length + 1,
      user_id: newId,
      bio: "Developer Profile Instance",
    });

    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return newUser;
  }

  // Read operation: SQL SELECT
  if (queryString.startsWith("SELECT * FROM users")) {
    return db.tables.users;
  }

  // Update operation: SQL UPDATE
  if (queryString.startsWith("UPDATE users")) {
    const [name, id] = params;
    const user = db.tables.users.find((u) => u.id === parseInt(id));
    if (!user) return null;

    if (!name)
      throw new Error("NOT NULL Constraint Violation: Name cannot be blank.");
    user.name = name;

    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return user;
  }

  // Delete operation: SQL DELETE
  if (queryString.startsWith("DELETE FROM users")) {
    const [id] = params;
    const targetId = parseInt(id);
    const userIndex = db.tables.users.findIndex((u) => u.id === targetId);
    if (userIndex === -1) return false;

    db.tables.users.splice(userIndex, 1);
    // Clean up corresponding foreign key rows to preserve referential data integrity
    db.tables.user_profiles = db.tables.user_profiles.filter(
      (p) => p.user_id !== targetId,
    );

    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return true;
  }
}

// Initializing the data vault layout
initializeDatabase();

// Building Server API Architecture
const server = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS",
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const routePath = parsedUrl.pathname;

  // Pillar 3: Mapping Complete Database Actions directly to RESTful HTTP endpoints
  if (routePath === "/users") {
    // 1. READ operation (HTTP GET = SQL SELECT)
    if (req.method === "GET") {
      const dataData = dbExecute("SELECT * FROM users");
      res.writeHead(200);
      res.end(JSON.stringify({ status: "success", data: dataData }));
      return;
    }

    // 2. CREATE operation (HTTP POST = SQL INSERT)
    if (req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => (body += chunk.toString()));
      req.on("end", () => {
        try {
          const payload = JSON.parse(body);
          const queryStr = "INSERT INTO users (name, email) VALUES ($1, $2)";
          const recordsInserted = dbExecute(queryStr, [
            payload.name,
            payload.email,
          ]);

          res.writeHead(201);
          res.end(
            JSON.stringify({
              status: "success",
              message: "Record permanently stored in the vault.",
              data: recordsInserted,
            }),
          );
        } catch (err) {
          res.writeHead(400);
          res.end(JSON.stringify({ status: "error", message: err.message }));
        }
      });
      return;
    }

    // 3. UPDATE operation (HTTP PUT = SQL UPDATE)
    if (req.method === "PUT") {
      let body = "";
      req.on("data", (chunk) => (body += chunk.toString()));
      req.on("end", () => {
        try {
          const payload = JSON.parse(body);
          const queryStr = "UPDATE users SET name = $1 WHERE id = $2";
          const recordUpdated = dbExecute(queryStr, [payload.name, payload.id]);

          if (!recordUpdated) {
            res.writeHead(404);
            res.end(
              JSON.stringify({
                status: "error",
                message: "User record not found.",
              }),
            );
          } else {
            res.writeHead(200);
            res.end(
              JSON.stringify({
                status: "success",
                message: "Data modified successfully.",
                data: recordUpdated,
              }),
            );
          }
        } catch (err) {
          res.writeHead(400);
          res.end(JSON.stringify({ status: "error", message: err.message }));
        }
      });
      return;
    }

    // 4. DELETE operation (HTTP DELETE = SQL DELETE)
    if (req.method === "DELETE") {
      const idParam = parsedUrl.searchParams.get("id");
      if (!idParam) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            status: "error",
            message: "Missing explicit row identity query parameter.",
          }),
        );
        return;
      }
      try {
        const queryStr = "DELETE FROM users WHERE id = $1";
        const operationSuccess = dbExecute(queryStr, [idParam]);
        if (operationSuccess) {
          res.writeHead(200);
          res.end(
            JSON.stringify({
              status: "success",
              message: "Record permanently purged from vault storage arrays.",
            }),
          );
        } else {
          res.writeHead(404);
          res.end(
            JSON.stringify({
              status: "error",
              message: "Target document entry not found.",
            }),
          );
        }
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ status: "error", message: err.message }));
      }
      return;
    }
  }

  res.writeHead(404);
  res.end(
    JSON.stringify({
      status: "error",
      message: "Route endpoint does not exist.",
    }),
  );
});

server.listen(PORT, () => {
  console.log(`========================================================`);
  console.log(` DECODELABS DATABASE PERSISTENCE CORE ENGINE ONLINE     `);
  console.log(` Structural schema constraints enforced successfully.   `);
  console.log(` API entry node running on: http://localhost:${PORT}/users `);
  console.log(`========================================================`);
});
