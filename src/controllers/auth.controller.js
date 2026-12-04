const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const supabase = require("../config/supabase");

const isText = (value) => typeof value === "string" && value.trim() !== "";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.register = async (req, res) => {
  try {
    const { name, lastname, email, password } = req.body || {};

    if (![name, lastname, email, password].every(isText)) {
      return res.status(400).json({
        message: "Nombre, apellido, correo y contraseña son obligatorios",
      });
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      return res.status(400).json({ message: "Correo electrónico inválido" });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "La contraseña debe tener al menos 8 caracteres",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
      .from("users")
      .insert([
        {
          name: name.trim(),
          lastname: lastname.trim(),
          email: email.trim(),
          password: hashedPassword,
        },
      ])
      .select("id,name,lastname,email");

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          message: "Ya existe una cuenta con ese correo",
        });
      }

      return res.status(400).json(error);
    }

    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!isText(email) || !isText(password)) {
      return res.status(400).json({
        message: "Correo y contraseña son obligatorios",
      });
    }

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !data) {
      return res.status(401).json({
        message: "Credenciales inválidas",
      });
    }

    const validPassword = await bcrypt.compare(password, data.password);

    if (!validPassword) {
      return res.status(401).json({
        message: "Credenciales inválidas",
      });
    }

    const token = jwt.sign(
      {
        id: data.id,
        email: data.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      },
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
