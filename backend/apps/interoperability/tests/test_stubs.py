"""Guard: the FHIR stub must never silently pretend to be implemented."""
from django.test import TestCase

from apps.interoperability.services import to_fhir_patient


class FHIRStubTests(TestCase):
    def test_fhir_export_is_explicitly_unimplemented(self):
        with self.assertRaises(NotImplementedError):
            to_fhir_patient(None)
