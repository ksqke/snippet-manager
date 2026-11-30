package apperr

import "net/http"

// Error is an API-facing error. Handlers render it as RFC 7807.
type Error struct {
	Status int
	Title  string
	Detail string
	Fields map[string]string
}

func (e *Error) Error() string {
	if e.Detail != "" {
		return e.Detail
	}
	return e.Title
}

func New(status int, title, detail string) *Error {
	return &Error{Status: status, Title: title, Detail: detail}
}

func BadRequest(detail string) *Error {
	return New(http.StatusBadRequest, "Bad Request", detail)
}

func Unauthorized(detail string) *Error {
	return New(http.StatusUnauthorized, "Unauthorized", detail)
}

func Forbidden(detail string) *Error {
	return New(http.StatusForbidden, "Forbidden", detail)
}

func NotFound(detail string) *Error {
	return New(http.StatusNotFound, "Not Found", detail)
}

func Conflict(detail string) *Error {
	return New(http.StatusConflict, "Conflict", detail)
}

func Validation(fields map[string]string) *Error {
	return &Error{
		Status: http.StatusUnprocessableEntity,
		Title:  "Validation failed",
		Detail: "One or more fields are invalid.",
		Fields: fields,
	}
}

func Internal(detail string) *Error {
	if detail == "" {
		detail = "An unexpected error occurred."
	}
	return New(http.StatusInternalServerError, "Internal Server Error", detail)
}

func NotImplemented(detail string) *Error {
	return New(http.StatusNotImplemented, "Not Implemented", detail)
}
