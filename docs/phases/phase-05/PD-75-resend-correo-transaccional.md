# PD-75 — Resend reemplaza a ZeptoMail como correo transaccional

- Estado: APROBADO por el PM (Julian) el 2026-12-21.
- Origen: decisión del PM al diseñar la sección de agendar diagnóstico (PD-76). La arquitectura original (Fase 00) preveía ZeptoMail.

## Decisión

El correo transaccional del sitio se envía con Resend, no con ZeptoMail.

- **Envío:** el Worker llama a la API HTTP de Resend (no SMTP). La llave de API va como secreto del Worker; no se escribe en el repositorio ni en el chat.
- **Cuenta:** Resend se usa con una cuenta exclusiva de serviciomunguia.com (decisión del PM, 2026-12-21); sus límites no se comparten con otros sitios.
- **Dominio:** se verifica serviciomunguia.com en Resend con los registros DNS que indique su panel. El DNS del dominio está en Cloudflare.
- **Buzón público:** `soporte@serviciomunguia.com`. Recibe por reenvío al Gmail que indique el cliente (Cloudflare Email Routing, a confirmar) y responde desde ese Gmail como soporte@ mediante el SMTP de Resend, como en los otros sitios del PM. Los correos al cliente llevan soporte@ como dirección de respuesta.
- **Destino temporal del reenvío (decisión del PM, 2026-12-21):** hasta el corte a producción, soporte@ reenvía a un Gmail del PM. La dirección se configura solo en Cloudflare Email Routing y no se escribe en este repositorio, que es público. Antes de producción se solicita al cliente el correo definitivo y se cambia el destino.
- **Aviso al negocio:** se envía desde `no-reply@serviciomunguia.com` (decisión del PM, 2026-12-21) hacia soporte@. Propuesta técnica, a confirmar: que lleve como dirección de respuesta el correo del cliente, para poder contestarle directamente.
- **Contenido de los correos:** el de PD-76 (confirmación con folio al cliente y aviso con el detalle al negocio). Ninguno promete un tiempo de respuesta ni confirma una cita.

## Verificado el 2026-12-21 (documentación pública de Resend)

- Plan gratuito: 3,000 correos al mes con un tope de 100 al día; varios destinatarios cuentan como correos separados.
- Una solicitud del formulario genera dos correos (cliente y negocio), por lo que el plan gratuito cubre unas 50 solicitudes al día.
- El límite diario y el número de dominios se aplican por cuenta de Resend; al ser exclusiva de este sitio, todo el cupo es de serviciomunguia.com.

## Efecto en el trabajo

- Los documentos vigentes que nombran ZeptoMail (por ejemplo AGENTS.md y la arquitectura) se actualizan en una tarea propia. Los registros históricos de `docs/phases/**` no se editan: este PD los sustituye.
- La llave de Resend y la verificación del dominio son requisitos previos al despliegue de la sección y se añaden a la lista previa al corte.
- Ninguna parte de esta decisión modifica código por sí misma.

## Pendiente

- Correo definitivo del cliente para el reenvío de soporte@ (se solicita antes de producción; requisito de la lista previa al corte).
- Dirección de envío del correo de confirmación al cliente (propuesta: soporte@, para que pueda responder).
