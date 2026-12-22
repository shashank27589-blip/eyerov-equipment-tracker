import { Router } from "express";
import { Equipment, types, statuses } from "./models.js";
function validate(req, res, next) {
  const { name, type, status } = req.body || {};
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 80 ||
    !types.includes(type) ||
    !statuses.includes(status)
  )
    return res
      .status(400)
      .json({
        message: "Enter a name (1-80 characters), valid type and status",
      });
  req.item = { name: name.trim(), type, status };
  next();
}
export default function equipmentRoutes(io) {
  const router = Router();
  router.param("id", (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id))
      return res.status(400).json({ message: "Invalid equipment ID" });
    next();
  });
  function respond(res, item, event) {
    if (!item)
      return res.status(404).json({ message: "Equipment no longer exists" });
    if (event) io.emit("equipment:" + event, item);
    res.status(event === "created" ? 201 : 200).json(item);
  }
  router.get("/", async (req, res) =>
    res.json(await Equipment.find().sort({ updatedAt: -1, _id: 1 })),
  );
  router.get("/:id", async (req, res) =>
    respond(res, await Equipment.findById(req.params.id)),
  );
  router.post("/", validate, async (req, res) =>
    respond(res, await Equipment.create(req.item), "created"),
  );
  router.put("/:id", validate, async (req, res) =>
    respond(
      res,
      await Equipment.findByIdAndUpdate(req.params.id, req.item, {
        new: true,
        runValidators: true,
      }),
      "updated",
    ),
  );
  router.delete("/:id", async (req, res) =>
    respond(res, await Equipment.findByIdAndDelete(req.params.id), "deleted"),
  );
  return router;
}
