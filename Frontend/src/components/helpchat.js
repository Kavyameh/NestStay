import { useState } from "react";

function Helpchat() {

  const [openChat, setOpenChat] = useState(false);

  const [message, setMessage] = useState("");

  const [chat, setChat] = useState([

    {
      sender:"bot",
      text:"Hi 👋 Welcome to NestStay Help Center!"
    }

  ]);

  const sendMessage = () => {

    if(message === ""){

      return;

    }

    const userMessage = {

      sender:"user",

      text:message

    };

    setChat([...chat, userMessage]);

    setMessage("");

    setTimeout(() => {

      const botReply = {

        sender:"bot",

        text:"Our support team will help you shortly 😄"

      };

      setChat((prev) => [...prev, botReply]);

    }, 1000);

  };

  return (

    <div>

      {/* FLOATING BUTTON */}

      <div
        className="help-button"
        onClick={() =>
          setOpenChat(!openChat)
        }
      >
        💬
      </div>

      {/* CHAT BOX */}

      {

        openChat && (

          <div className="chat-container">

            <div className="chat-header">

              <h2>Help Center</h2>

            </div>

            <div className="chat-messages">

              {

                chat.map((msg, index) => (

                  <div
                    key={index}
                    className={
                      msg.sender === "user"

                      ? "user-message"

                      : "bot-message"
                    }
                  >

                    {msg.text}

                  </div>

                ))

              }

            </div>

            <div className="chat-input">

              <input
                type="text"
                placeholder="Type your message..."
                value={message}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
              />

              <button onClick={sendMessage}>
                Send
              </button>

            </div>

          </div>

        )

      }

    </div>

  );

}

export default Helpchat;