
import { useState } from "react";
import Navbar from "../components/navbar";

function Adminproperties() {
  const [search, setSearch] = useState("");

  // Backend integration will be added later.
  const [properties] = useState([]);

  const filteredProperties = properties.filter((property) =>
    property.title?.toLowerCase().includes(search.toLowerCase()) ||
    property.location?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <Navbar />

      <div className="auth-container">
        <div className="auth-box" style={{ maxWidth: "1100px" }}>
          <h1>Property Management</h1>
          <p>Manage all properties listed on NestStay.</p>

          <input
            type="text"
            placeholder="Search property or location"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <h3>Total Properties: {filteredProperties.length}</h3>

          {filteredProperties.length === 0 ? (
            <p>Property data will appear after backend integration.</p>
          ) : (
            filteredProperties.map((property) => (
              <div
                key={property._id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "10px",
                  padding: "16px",
                  marginTop: "15px"
                }}
              >
                <h3>{property.title}</h3>
                <p>Location: {property.location}</p>
                <p>Price: ₹{property.price} / night</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Adminproperties;
