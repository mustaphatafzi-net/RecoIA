package com.recoia.studentservice.grpc;

import com.recoia.grpc.student.ProfileReply;
import com.recoia.grpc.student.ProfileRequest;
import com.recoia.grpc.student.SkillMessage;
import com.recoia.grpc.student.StudentProfileServiceGrpc;
import com.recoia.studentservice.dto.StudentResponse;
import com.recoia.studentservice.dto.StudentSkillDto;
import com.recoia.studentservice.exception.StudentNotFoundException;
import com.recoia.studentservice.service.StudentService;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import org.springframework.grpc.server.service.GrpcService;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Le "controller" gRPC de student-service : meme travail que GET /students/me,
 * mais appele par recommendation-service via gRPC (port 9083).
 */
@GrpcService
@RequiredArgsConstructor
public class StudentGrpcService extends StudentProfileServiceGrpc.StudentProfileServiceImplBase {

    private final StudentService studentService;
    private final TransactionTemplate transactionTemplate;   // garde la base ouverte pendant la lecture

    @Override
    public void getProfile(ProfileRequest request, StreamObserver<ProfileReply> responseObserver) {
        try {
            StudentResponse profile = transactionTemplate.execute(
                    status -> studentService.getMyProfile(request.getUserId()));

            ProfileReply.Builder reply = ProfileReply.newBuilder()
                    .setId(profile.id())
                    .setUserId(profile.userId())
                    .setAcademicLevel(profile.academicLevel() == null ? "" : profile.academicLevel().name())
                    .setProfessionalGoal(profile.professionalGoal() == null ? "" : profile.professionalGoal())
                    .addAllCategoryIds(profile.categoryIds());
            for (StudentSkillDto skill : profile.skills()) {
                reply.addSkills(SkillMessage.newBuilder()
                        .setSkillId(skill.skillId())
                        .setLevel(skill.level().name()));
            }

            responseObserver.onNext(reply.build());   // envoie la reponse
            responseObserver.onCompleted();           // dit "j'ai fini"
        } catch (StudentNotFoundException e) {
            // l'equivalent gRPC du 404
            responseObserver.onError(Status.NOT_FOUND.withDescription(e.getMessage()).asRuntimeException());
        }
    }
}
