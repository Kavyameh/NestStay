
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/navbar";
import { useNavigate, useParams } from "react-router-dom";

function Editproperty() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState({
    title: "",
    location: "",
    price: "",
    image: "",
    description: ""
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          `http://https://neststay-backend.onrender.com/api/properties/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = response.data;

        setProperty({
          title: data.title || "",
          location: data.location || "",
          price: data.price || "",
          image: data.image || "",
          description: data.description || ""
        });
      } catch (error) {
        alert("Unable to load property details.");
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const handleChange = (e) => {
    setProperty({
      ...property,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.put(
        `http://https://neststay-backend.onrender.com/api/properties/${id}`,
        property,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      alert("Property updated successfully!");
      navigate("/host/properties");
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to update property"
      );
    }
  };

  if (loading) return <p>Loading property...</p>;

  return (
    <div>
      <Navbar />

      <div className="auth-container">
        <div className="auth-box">
          <h1>Edit Property</h1>

          <input
            name="title"
            placeholder="Property Title"
            value={property.title}
            onChange={handleChange}
          />

          <input
            name="location"
            placeholder="Location"
            value={property.location}
            onChange={handleChange}
          />

          <input
            name="price"
            type="number"
            placeholder="Price"
            value={property.price}
            onChange={handleChange}
          />

          <input
            name="image"
            placeholder="Image URL"
            value={property.image}
            onChange={handleChange}
          />

          <textarea
            name="description"
            placeholder="Property Description"
            value={property.description}
            onChange={handleChange}
          />

          <button onClick={handleUpdate}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

export default Editproperty;
