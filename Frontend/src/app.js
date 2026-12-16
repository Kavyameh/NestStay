
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Existing pages
import Home from "./pages/home";
import Login from "./pages/login";
import Signup from "./pages/signup";
import Resetpassword from "./pages/resetpassword";
import Forgotpassword from "./pages/forgotpassword";
import Profile from "./pages/profile";
import Addproperty from "./pages/addproperty";
import Bookings from "./pages/bookings";
import Propertydetails from "./pages/propertydetails";
import Help from "./pages/help";
import Paymentsuccess from "./pages/paymentsuccess";
import AdminCancellations from "./pages/admincancellations";

// Password page
import Changepassword from "./pages/changepassword";

// Host pages
import Hostdashboard from "./pages/hostdashboard";
import Hostproperties from "./pages/hostproperty";
import Hostbookings from "./pages/hostbookings";
import Hostearnings from "./pages/hostearnings";
import Hostavailability from "./pages/hostavailability";
import Editproperty from "./pages/editproperty";

// Admin pages
import Admindashboard from "./pages/admindashboard";
import Adminhosts from "./pages/adminhosts";
import Adminusers from "./pages/adminusers";
import Adminproperties from "./pages/adminproperties";
import Adminbookings from "./pages/adminbookings";
import Adminhoststatus from "./pages/adminhoststatus";

// Route protection
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public pages */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgotpassword" element={<Forgotpassword />} />
        <Route path="/resetpassword" element={<Resetpassword />} />
        <Route path="/change-password" element={<Changepassword />} />
        <Route path="/help" element={<Help />} />

        <Route
          path="/propertydetails/:id"
          element={<Propertydetails />}
        />

        {/* Customer pages */}
        <Route
          path="/bookings"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <Bookings />
            </ProtectedRoute>
          }
        />

        {/* Common logged-in pages */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={["customer", "host", "admin"]}>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Host pages */}
        <Route
          path="/host/dashboard"
          element={
            <ProtectedRoute allowedRoles={["host"]}>
              <Hostdashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/host/properties"
          element={
            <ProtectedRoute allowedRoles={["host"]}>
              <Hostproperties />
            </ProtectedRoute>
          }
        />

        <Route
          path="/host/bookings"
          element={
            <ProtectedRoute allowedRoles={["host"]}>
              <Hostbookings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/host/earnings"
          element={
            <ProtectedRoute allowedRoles={["host"]}>
              <Hostearnings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/host/availability"
          element={
            <ProtectedRoute allowedRoles={["host"]}>
              <Hostavailability />
            </ProtectedRoute>
          }
        />

        <Route
          path="/addproperty"
          element={
            <ProtectedRoute allowedRoles={["host", "admin"]}>
              <Addproperty />
            </ProtectedRoute>
          }
        />

        <Route
          path="/edit-property/:id"
          element={
            <ProtectedRoute allowedRoles={["host", "admin"]}>
              <Editproperty />
            </ProtectedRoute>
          }
        />

        {/* Admin pages */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Admindashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/hosts"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Adminhosts />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/hosts/status"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Adminhoststatus />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Adminusers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/properties"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Adminproperties />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Adminbookings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/cancellations"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminCancellations />
            </ProtectedRoute>
          }
        />

        {/* Payment */}
        <Route
          path="/paymentsuccess"
          element={<Paymentsuccess />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
