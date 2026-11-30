const supabase = require("../config/supabase");

exports.getUsers = async (req, res) => {
  const { data, error } = await supabase
    .from("users")
    .select("id,name,lastname,email,created_at");

  if (error) {
    return res.status(400).json(error);
  }

  res.json(data);
};

exports.getUserById = async (req, res) => {
  const { data, error } = await supabase
    .from("users")
    .select("id,name,lastname,email")
    .eq("id", req.params.id)
    .single();

  if (error) {
    return res.status(400).json(error);
  }

  res.json(data);
};

exports.createUser = async (req, res) => {
  const { data, error } = await supabase
    .from("users")
    .insert([req.body])
    .select();

  if (error) {
    return res.status(400).json(error);
  }

  res.status(201).json(data);
};

exports.updateUser = async (req, res) => {
  const { data, error } = await supabase
    .from("users")
    .update(req.body)
    .eq("id", req.params.id)
    .select();

  if (error) {
    return res.status(400).json(error);
  }

  res.json(data);
};

exports.deleteUser = async (req, res) => {
  const { error } = await supabase
    .from("users")
    .delete()
    .eq("id", req.params.id);

  if (error) {
    return res.status(400).json(error);
  }

  res.json({
    message: "Usuario eliminado",
  });
};
