// Tools the chat model may call. Currently one: it can ask to look at the
// actual meal photo. The server resolves the call by injecting the image, so
// the (vision-capable) model can answer questions grounded in what it sees.
export const VIEW_PHOTO = "view_meal_photo";

export const CHAT_TOOLS = [
  {
    type: "function",
    function: {
      name: VIEW_PHOTO,
      description:
        "Look at the actual photo of the meal the user uploaded. Call this whenever the question depends on visual detail (portion size, ingredients, how it's cooked, what's on the plate) rather than just the nutrition numbers.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
];
