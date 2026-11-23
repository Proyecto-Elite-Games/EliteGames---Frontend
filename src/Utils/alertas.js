import Swal from "sweetalert2";

const BASE_DARK = {
  background: "#131826",
  color: "#ffffff",
  confirmButtonColor: "#00ff66",
};

export const alertaExito = (titulo, texto, timer = 1800) =>
  Swal.fire({
    ...BASE_DARK,
    icon: "success",
    title: titulo,
    text: texto,
    timer,
    showConfirmButton: !timer,
    confirmButtonText: '<span style="color:#070a12;font-weight:800;">Continuar</span>',
  });

export const alertaError = (titulo, texto) =>
  Swal.fire({
    ...BASE_DARK,
    icon: "error",
    title: titulo,
    text: texto,
    confirmButtonColor: "#7c3aed",
    confirmButtonText: "Entendido",
  });

export const alertaAdvertencia = (titulo, texto) =>
  Swal.fire({
    ...BASE_DARK,
    icon: "warning",
    title: titulo,
    text: texto,
    confirmButtonColor: "#7c3aed",
    confirmButtonText: "Revisar",
  });

export const alertaConfirmar = (titulo, texto, textoConfirmar = "Sí, continuar") =>
  Swal.fire({
    ...BASE_DARK,
    icon: "question",
    title: titulo,
    text: texto,
    showCancelButton: true,
    confirmButtonColor: "#00ff66",
    cancelButtonColor: "#ef4444",
    confirmButtonText: `<span style="color:#070a12;font-weight:800;">${textoConfirmar}</span>`,
    cancelButtonText: "Cancelar",
  });