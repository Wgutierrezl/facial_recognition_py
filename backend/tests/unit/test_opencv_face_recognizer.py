"""OpenCV YuNet + SFace adapter with stubbed cv2 objects. No model files, no network."""

from pathlib import Path

import cv2
import numpy as np
import pytest

from app.adapters.outbound.opencv.face_recognizer import (
    DEFAULT_COSINE_THRESHOLD,
    OpenCvFaceRecognizer,
)
from app.domain.errors import EnrollmentPhotosMismatchError, NoFaceDetectedError
from tests.fakes import InMemoryFaceEmbeddingStore


def face_row(x, y, w, h, score=0.99):
    """One YuNet detection row: box, 5 landmarks (x, y), score."""
    return [x, y, w, h, *([0.0] * 10), score]


def pixels(key: int, height: int = 10, width: int = 20) -> np.ndarray:
    """A fake decoded image whose first pixel identifies the scenario."""
    return np.full((height, width, 3), key, dtype=np.uint8)


class StubDetector:
    """cv2.FaceDetectorYN look-alike: detections are looked up by image key."""

    def __init__(self, faces_by_key):
        self.faces_by_key = faces_by_key
        self.input_sizes = []

    def setInputSize(self, size):
        self.input_sizes.append(tuple(size))

    def detect(self, image):
        rows = self.faces_by_key.get(int(image[0, 0, 0]), [])
        return (1, np.array(rows, dtype=np.float32)) if rows else (1, None)


class StubRecognizer:
    """cv2.FaceRecognizerSF look-alike: embedding chosen by (image key, face width)."""

    def __init__(self, embeddings):
        self.embeddings = embeddings
        self.aligned = []

    def alignCrop(self, image, face):
        key = (int(image[0, 0, 0]), int(face[2]))
        self.aligned.append(key)
        return key

    def feature(self, aligned):
        return np.array([self.embeddings[aligned]], dtype=np.float32)


@pytest.fixture
def model_files(tmp_path):
    detector = tmp_path / "yunet.onnx"
    recognizer = tmp_path / "sface.onnx"
    detector.write_bytes(b"onnx")
    recognizer.write_bytes(b"onnx")
    return detector, recognizer


def build(model_files, *, faces=None, embeddings=None, threshold=DEFAULT_COSINE_THRESHOLD,
          decoder=None):
    store = InMemoryFaceEmbeddingStore()
    detector = StubDetector(faces or {})
    recognizer = StubRecognizer(embeddings or {})
    created = []
    kwargs = {} if decoder is None else {"image_decoder": decoder}
    adapter = OpenCvFaceRecognizer(
        store,
        detector_model_path=model_files[0],
        recognizer_model_path=model_files[1],
        cosine_threshold=threshold,
        detector_factory=lambda path: created.append(("detector", path)) or detector,
        recognizer_factory=lambda path: created.append(("recognizer", path)) or recognizer,
        **kwargs,
    )
    return adapter, store, detector, recognizer, created


def key_decoder(image: bytes):
    return pixels(image[0])


def test_default_threshold_is_the_sface_recommended_cosine_value():
    assert DEFAULT_COSINE_THRESHOLD == 0.363


def test_index_face_without_face_raises_and_stores_nothing(model_files):
    adapter, store, *_ = build(model_files, decoder=key_decoder)

    with pytest.raises(NoFaceDetectedError):
        adapter.index_face(bytes([1]), external_id="ext")

    assert store.rows == []


def test_index_face_stores_float32_embedding_of_the_largest_face(model_files):
    faces = {1: [face_row(0, 0, 5, 5), face_row(2, 2, 9, 8), face_row(1, 1, 7, 7)]}
    embeddings = {(1, 9): [1.0, 0.0, 0.0], (1, 5): [0.0, 1.0, 0.0], (1, 7): [0.0, 0.0, 1.0]}
    adapter, store, detector, recognizer, _ = build(
        model_files, faces=faces, embeddings=embeddings, decoder=key_decoder
    )

    face_id = adapter.index_face(bytes([1]), external_id="ext-1")

    assert recognizer.aligned == [(1, 9)]
    assert detector.input_sizes == [(20, 10)]
    [(stored_id, external_id, embedding)] = store.rows
    assert (stored_id, external_id) == (face_id, "ext-1")
    assert np.frombuffer(embedding, dtype=np.float32).tolist() == [1.0, 0.0, 0.0]


def test_index_face_returns_a_new_unique_id_each_time(model_files):
    adapter, *_ = build(
        model_files, faces={1: [face_row(0, 0, 5, 5)]}, embeddings={(1, 5): [1.0, 0.0]},
        decoder=key_decoder,
    )

    first = adapter.index_face(bytes([1]), external_id="a")
    second = adapter.index_face(bytes([1]), external_id="b")

    assert first != second
    assert len(first) == 36  # UUID string


def test_search_face_returns_match_above_threshold_and_none_below(model_files):
    faces = {1: [face_row(0, 0, 5, 5)], 2: [face_row(0, 0, 5, 5)], 3: [face_row(0, 0, 5, 5)]}
    embeddings = {
        (1, 5): [1.0, 0.0],
        (2, 5): [0.9, 0.3],  # cosine ~0.95 with (1, 0)
        (3, 5): [0.3, 0.95],  # cosine ~0.30 with (1, 0)
    }
    adapter, *_ = build(model_files, faces=faces, embeddings=embeddings, decoder=key_decoder)
    face_id = adapter.index_face(bytes([1]), external_id="ext")

    assert adapter.search_face(bytes([2])) == face_id
    assert adapter.search_face(bytes([3])) is None


def test_search_face_threshold_is_configurable(model_files):
    faces = {1: [face_row(0, 0, 5, 5)], 2: [face_row(0, 0, 5, 5)]}
    embeddings = {(1, 5): [1.0, 0.0], (2, 5): [0.3, 0.95]}
    adapter, *_ = build(
        model_files, faces=faces, embeddings=embeddings, threshold=0.2, decoder=key_decoder
    )
    face_id = adapter.index_face(bytes([1]), external_id="ext")

    assert adapter.search_face(bytes([2])) == face_id


def test_search_face_returns_the_best_of_several_matches(model_files):
    faces = {key: [face_row(0, 0, 5, 5)] for key in (1, 2, 3, 4)}
    embeddings = {
        (1, 5): [1.0, 0.0, 0.0],
        (2, 5): [0.0, 1.0, 0.0],
        (3, 5): [0.7, 0.7, 0.0],
        (4, 5): [0.6, 0.8, 0.0],  # cosine 0.60, 0.80 and 0.99: all above threshold, (3) best
    }
    adapter, *_ = build(model_files, faces=faces, embeddings=embeddings, decoder=key_decoder)
    ids = {key: adapter.index_face(bytes([key]), external_id=str(key)) for key in (1, 2, 3)}

    assert adapter.search_face(bytes([4])) == ids[3]


def test_search_face_without_face_or_gallery_returns_none(model_files):
    faces = {2: [face_row(0, 0, 5, 5)]}
    adapter, *_ = build(
        model_files, faces=faces, embeddings={(2, 5): [1.0, 0.0]}, decoder=key_decoder
    )

    assert adapter.search_face(bytes([1])) is None  # no face
    assert adapter.search_face(bytes([2])) is None  # empty gallery


def test_reset_clears_the_store_and_reports_whether_anything_was_deleted(model_files):
    adapter, store, *_ = build(
        model_files, faces={1: [face_row(0, 0, 5, 5)]}, embeddings={(1, 5): [1.0, 0.0]},
        decoder=key_decoder,
    )
    adapter.index_face(bytes([1]), external_id="ext")

    assert adapter.reset() is True
    assert store.rows == []
    assert adapter.search_face(bytes([1])) is None
    assert adapter.reset() is False


def test_ensure_ready_loads_models_once(model_files):
    adapter, _, _, _, created = build(model_files)

    adapter.ensure_ready()
    adapter.ensure_ready()

    assert created == [("detector", str(model_files[0])), ("recognizer", str(model_files[1]))]


@pytest.mark.parametrize("missing", [0, 1])
def test_missing_model_file_raises_a_clear_error(model_files, missing):
    Path(model_files[missing]).unlink()
    adapter, _, _, _, created = build(model_files)

    with pytest.raises(RuntimeError) as error:
        adapter.ensure_ready()

    message = str(error.value)
    assert str(model_files[missing]) in message
    assert "download_opencv_models.sh" in message
    assert created == []
    with pytest.raises(RuntimeError):
        adapter.search_face(b"image")


def test_default_decoder_reads_real_image_bytes(model_files):
    ok, encoded = cv2.imencode(".png", pixels(1, height=12, width=30))
    assert ok
    adapter, _, detector, _, _ = build(
        model_files, faces={1: [face_row(0, 0, 5, 5)]}, embeddings={(1, 5): [1.0, 0.0]}
    )

    adapter.index_face(encoded.tobytes(), external_id="ext")

    assert detector.input_sizes == [(30, 12)]


@pytest.mark.parametrize("image", [b"", b"not an image"])
def test_undecodable_image_counts_as_no_face(model_files, image):
    adapter, *_ = build(model_files)

    with pytest.raises(NoFaceDetectedError):
        adapter.index_face(image, external_id="ext")
    assert adapter.search_face(image) is None


# --- Multi-photo enrollment -------------------------------------------------


def enrollment_scenario(model_files):
    """Keys 1-3: one person (main + 2 extras); 4: query close only to extra 3; 5: a stranger."""
    faces = {key: [face_row(0, 0, 5, 5)] for key in (1, 2, 3, 4, 5)}
    embeddings = {
        (1, 5): [1.0, 0.0, 0.0],
        (2, 5): [0.9, 0.3, 0.0],  # cosine ~0.95 with the main photo
        (3, 5): [0.6, 0.8, 0.0],  # cosine 0.60 with the main photo
        (4, 5): [0.0, 1.0, 0.0],  # cosine 0.0 with main, 0.32 with extra 2, 0.80 with extra 3
        (5, 5): [0.0, 0.0, 1.0],  # orthogonal to everyone
    }
    return build(model_files, faces=faces, embeddings=embeddings, decoder=key_decoder)


def test_index_face_with_extra_images_stores_every_embedding_under_one_face_id(model_files):
    adapter, store, *_ = enrollment_scenario(model_files)

    face_id = adapter.index_face(bytes([1]), "ext", extra_images=[bytes([2]), bytes([3])])

    [(stored_id, external_id, embedding)] = store.rows
    assert (stored_id, external_id) == (face_id, "ext")
    vectors = np.frombuffer(embedding, dtype=np.float32).reshape(3, -1)
    np.testing.assert_allclose(vectors, [[1.0, 0.0, 0.0], [0.9, 0.3, 0.0], [0.6, 0.8, 0.0]])


def test_search_face_matches_the_best_photo_of_a_multi_photo_enrollment(model_files):
    adapter, *_ = enrollment_scenario(model_files)
    face_id = adapter.index_face(bytes([1]), "ext", extra_images=[bytes([2]), bytes([3])])

    # Below the threshold against the main photo alone, above it against extra 3.
    assert adapter.search_face(bytes([4])) == face_id
    assert adapter.search_face(bytes([5])) is None


def test_single_photo_rows_and_multi_photo_rows_are_searched_together(model_files):
    adapter, *_ = enrollment_scenario(model_files)
    multi = adapter.index_face(bytes([1]), "a", extra_images=[bytes([3])])
    single = adapter.index_face(bytes([5]), "b")

    assert adapter.search_face(bytes([4])) == multi
    assert adapter.search_face(bytes([5])) == single


def test_index_face_rejects_extra_image_of_another_person_and_stores_nothing(model_files):
    adapter, store, *_ = enrollment_scenario(model_files)

    with pytest.raises(EnrollmentPhotosMismatchError) as error:
        adapter.index_face(bytes([1]), "ext", extra_images=[bytes([2]), bytes([5])])

    assert str(error.value) == "The extra photos must show the same person as the main photo"
    assert store.rows == []


def test_index_face_rejects_extra_image_without_face_and_stores_nothing(model_files):
    adapter, store, *_ = enrollment_scenario(model_files)

    with pytest.raises(NoFaceDetectedError):
        adapter.index_face(bytes([1]), "ext", extra_images=[bytes([9])])

    assert store.rows == []


def test_large_photo_is_downscaled_before_detection(model_files):
    """YuNet misses faces that fill a full-resolution phone photo (1200x1600 finds none)."""
    faces = {4: [face_row(10, 10, 100, 120)]}
    embeddings = {(4, 100): [1.0, 0.0]}
    adapter, store, detector, recognizer, _ = build(
        model_files,
        faces=faces,
        embeddings=embeddings,
        decoder=lambda image: pixels(4, height=1600, width=1200),
    )

    adapter.index_face(b"photo", external_id="ext")

    assert detector.input_sizes == [(480, 640)]
    assert recognizer.aligned == [(4, 100)]
    assert len(store.rows) == 1


def test_small_photo_keeps_its_size(model_files):
    faces = {4: [face_row(1, 1, 5, 5)]}
    adapter, _, detector, _, _ = build(
        model_files,
        faces=faces,
        embeddings={(4, 5): [1.0]},
        decoder=lambda image: pixels(4, height=480, width=640),
    )

    adapter.index_face(b"photo", external_id="ext")

    assert detector.input_sizes == [(640, 480)]
