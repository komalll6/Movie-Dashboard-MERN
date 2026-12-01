// import jwt from "jsonwebtoken";

// export const protect = async (req, res, next) => {
//   let token;

//   const authHeader = req.headers.authorization;

//   if (authHeader && authHeader.startsWith("Bearer")) {
//     try {
//       // Token string se 'Bearer ' space aur extra quotes saaf karein
//       token = authHeader.split(" ")[1];

//       if (token) {
//         token = token.replace(/^"(.*)"$/, "$1").trim();
//       }

//       // ✅ FIX: Same secret key as authcontroller.js ("secretkey123")
//       const secret = process.env.JWT_SECRET || "secretkey123";

//       const decoded = jwt.verify(token, secret);

//       req.user = decoded;
//       return next();
//     } catch (error) {
//       console.error("JWT Verification Error:", error.message);
//       return res.status(401).json({
//         success: false,
//         message: "Not authorized, token invalid or expired",
//       });
//     }
//   }

//   if (!token) {
//     return res.status(401).json({
//       success: false,
//       message: "Not authorized, no token provided",
//     });
//   }
// };


//new
import jwt from "jsonwebtoken";
import User from "../model/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    let token = req.cookies?.jwt || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized, no token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey123");
    
    // Decoded token contains userId
    req.user = await User.findById(decoded.userId).select("-password");

    if (!req.user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    next();
  } catch (error) {
    console.log("Error in protectRoute middleware: ", error.message);
    res.status(401).json({ success: false, message: "Not authorized, token failed" });
  }
};

// Alias export to support both import { protect } and { protectRoute }
export const protect = protectRoute;