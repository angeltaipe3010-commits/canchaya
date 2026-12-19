# Cómo trabajamos en este repositorio

La rama `main` siempre debe funcionar. Cada integrante trabaja en su propia rama y la une con un pull request.

## Primera vez

Requisitos: Git y Node.js 22 o superior.

```
git clone https://github.com/angeltaipe3010-commits/canchaya.git
cd canchaya
npm install
```

Pedir el archivo `.env` al Product Owner y copiarlo en la carpeta `canchaya`. Sin ese archivo, la web abre en modo demostración.

```
npm run dev
```

## Cada cambio

1. Crear una rama: `git switch -c tipo/nombre-corto` (por ejemplo, `feat/horas-libres`).
2. Hacer el cambio y probarlo en el navegador.
3. Comprobar que compila: `npm run build`.
4. Guardar y subir:

```
git add .
git commit -m "feat: muestra las horas libres del día"
git push -u origin feat/horas-libres
```

5. En GitHub, abrir el pull request y pedir la revisión de otro integrante.
6. Unirlo a `main` cuando esté aprobado.

Tipos de commit: `feat` (función nueva), `fix` (corrección), `docs` (documentación) y `test` (pruebas).

## Nunca subir

- El archivo `.env`.
- Contraseñas ni la clave `secret` o `service_role` de Supabase.
