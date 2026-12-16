import Navbar from "../components/navbar";

function Help() {

  return (

    <div>

      <Navbar />

      <div className="help-page">

        <h1>Help Center</h1>

        <div className="faq-card">

          <h2>
            Booking Issues
          </h2>

          <p>
            Facing issues while booking?
            Contact our support team.
          </p>

        </div>

        <div className="faq-card">

          <h2>
            Cancellation Policy
          </h2>

          <p>
            Free cancellation within
            24 hours of booking.
          </p>

        </div>

        <div className="faq-card">

          <h2>
            Payment Support
          </h2>

          <p>
            Payments are secured with
            encrypted transactions.
          </p>

        </div>

        <div className="faq-card">

          <h2>
            Contact Support
          </h2>

          <p>
            support@neststay.com
          </p>

        </div>

      </div>

    </div>

  );

}

export default Help;