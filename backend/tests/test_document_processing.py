
from unittest.mock import Mock

import pymupdf
import pytest
from docx import Document as DocxDocument

from app.core.config import settings
from app.models.document import Document, DocumentStatus
from app.services.document.processing_service import (
    DocumentProcessingError,
    extract_text,
    process_document,
)


def test_extract_text_from_txt(tmp_path):
    file_path = tmp_path / "requirements.txt"
    file_path.write_text(
        "  Functional Requirements  \n\n\nAuthentication\tSystem ",
        encoding="utf-8",
    )

    result = extract_text(file_path)

    assert result == "Functional Requirements\n\nAuthentication System"


def test_extract_text_from_markdown(tmp_path):
    file_path = tmp_path / "requirements.md"
    file_path.write_text(
        "# Nexora Requirements\n\n- Authentication\n- Document Upload",
        encoding="utf-8",
    )

    result = extract_text(file_path)

    assert "# Nexora Requirements" in result
    assert "- Authentication" in result
    assert "- Document Upload" in result


def test_extract_text_from_docx(tmp_path):
    file_path = tmp_path / "requirements.docx"

    doc = DocxDocument()
    doc.add_paragraph("Nexora Functional Requirements")
    doc.add_paragraph("Users must authenticate before uploading documents.")

    table = doc.add_table(rows=1, cols=2)
    table.cell(0, 0).text = "Requirement"
    table.cell(0, 1).text = "Priority"
    doc.save(file_path)

    result = extract_text(file_path)

    assert "Nexora Functional Requirements" in result
    assert "authenticate before uploading" in result
    assert "Requirement | Priority" in result


def test_extract_text_from_pdf(tmp_path):
    file_path = tmp_path / "requirements.pdf"

    with pymupdf.open() as pdf:
        page = pdf.new_page()
        page.insert_text((72, 72), "Nexora PDF Requirements")
        pdf.save(file_path)

    result = extract_text(file_path)

    assert "Nexora PDF Requirements" in result


def test_extract_text_rejects_empty_document(tmp_path):
    file_path = tmp_path / "empty.txt"
    file_path.write_text("   \n\n  ", encoding="utf-8")

    with pytest.raises(DocumentProcessingError, match="No readable text"):
        extract_text(file_path)


def test_extract_text_rejects_unsupported_extension(tmp_path):
    file_path = tmp_path / "requirements.csv"
    file_path.write_text("id,name", encoding="utf-8")

    with pytest.raises(DocumentProcessingError, match="Unsupported"):
        extract_text(file_path)


def test_process_document_persists_extracted_text(tmp_path, monkeypatch):
    storage_root = tmp_path / "documents"
    document_path = storage_root / "1" / "requirements.txt"
    document_path.parent.mkdir(parents=True)
    document_path.write_text(
        "Nexora must extract software requirements.",
        encoding="utf-8",
    )

    monkeypatch.setattr(settings, "DOCUMENT_STORAGE_PATH", str(storage_root))

    document = Document(
        id=1,
        project_id=1,
        uploaded_by_id=1,
        original_filename="requirements.txt",
        storage_key="1/requirements.txt",
        mime_type="text/plain",
        file_size=document_path.stat().st_size,
        checksum_sha256="a" * 64,
    )

    db = Mock()

    result = process_document(db, document)

    assert result.status == DocumentStatus.PROCESSED
    assert result.extracted_text == "Nexora must extract software requirements."
    assert result.failure_reason is None
    assert db.commit.call_count == 2
    db.refresh.assert_called_once_with(document)


def test_process_document_marks_missing_file_failed(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "DOCUMENT_STORAGE_PATH", str(tmp_path))

    document = Document(
        id=2,
        project_id=1,
        uploaded_by_id=1,
        original_filename="missing.txt",
        storage_key="1/missing.txt",
        mime_type="text/plain",
        file_size=100,
        checksum_sha256="b" * 64,
    )

    db = Mock()

    with pytest.raises(DocumentProcessingError, match="missing"):
        process_document(db, document)

    assert document.status == DocumentStatus.FAILED
    assert document.failure_reason == "Stored document file is missing."
    assert db.commit.call_count == 2

